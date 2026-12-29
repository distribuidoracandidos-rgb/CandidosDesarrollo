-- Candido's: correcciones acumuladas para comprobantes y movimientos.
-- Aplicar después de 001 a 007.

-- El frontend permite registrar WhatsApp, Foto o PDF como medio de envío.
alter table public.comprobantes_ventas
  drop constraint if exists comprobantes_ventas_envio_medio_check;
alter table public.comprobantes_ventas
  add constraint comprobantes_ventas_envio_medio_check
  check (envio_medio is null or envio_medio in ('Foto', 'PDF', 'WhatsApp'));

-- Sincronizar la secuencia con el mayor número ya emitido. El UPDATE bloquea
-- la fila de secuencia y evita que dos altas concurrentes tomen el mismo número.
update public.comprobantes_ventas_secuencia
set ultimo_numero = greatest(
  ultimo_numero,
  coalesce((select max(numero) from public.comprobantes_ventas), 0)
)
where id = true;

-- Permitir borrar movimientos solo al administrador. No se habilita UPDATE:
-- alterar movimientos históricos directamente rompería el saldo acumulado.
grant delete on public.inventario_movimientos to authenticated;

-- La baja de una compra se registra como movimiento compensatorio, nunca se
-- borra el asiento original. Así queda trazabilidad y el stock se revierte.
alter table public.inventario_movimientos
  drop constraint if exists inventario_movimientos_tipo_check;
alter table public.inventario_movimientos
  add constraint inventario_movimientos_tipo_check
  check (tipo in ('compra','venta','reversion_venta','ajuste_entrada','anulacion_compra'));

create or replace function public.anular_compra_inventario(p_movimiento_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v public.inventario_movimientos%rowtype;
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Acceso denegado: se requiere rol admin.';
  end if;
  select * into v from public.inventario_movimientos
    where id = p_movimiento_id and tipo = 'compra' for update;
  if not found then raise exception 'La compra no existe o ya fue anulada.'; end if;
  if exists (
    select 1 from public.inventario_movimientos
    where tipo = 'anulacion_compra' and notas = 'Anulación de compra ' || p_movimiento_id::text
  ) then raise exception 'Esta compra ya fue anulada.'; end if;
  insert into public.inventario_movimientos(
    inventario_producto_id,tipo,cantidad,costo_unitario,producto_nombre,formato,notas
  ) values (
    v.inventario_producto_id,'anulacion_compra',v.cantidad,v.costo_unitario,
    v.producto_nombre,v.formato,'Anulación de compra ' || p_movimiento_id::text
  );
end; $$;

revoke all on function public.anular_compra_inventario(uuid) from public, anon;
grant execute on function public.anular_compra_inventario(uuid) to authenticated;

-- La función que aplica movimientos entiende la anulación como una salida.
create or replace function public.aplicar_movimiento_inventario()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_delta numeric(14,3);
begin
  if auth.uid() is not null and coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Acceso denegado: se requiere rol admin.';
  end if;
  select producto, formato into new.producto_nombre, new.formato
  from public.inventario_productos where id = new.inventario_producto_id;
  if new.tipo in ('compra','reversion_venta','ajuste_entrada') then v_delta := new.cantidad;
  elsif new.tipo in ('venta','anulacion_compra') then v_delta := -new.cantidad;
  else raise exception 'Tipo de movimiento inválido.';
  end if;
  update public.inventario_productos
    set stock_actual = stock_actual + v_delta, actualizado_en = now()
    where id = new.inventario_producto_id;
  return new;
end; $$;

create or replace function public.editar_compra_inventario(
  p_movimiento_id uuid,
  p_inventario_producto_id uuid,
  p_cantidad numeric,
  p_costo_unitario numeric default null,
  p_notas text default null
)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v public.inventario_movimientos%rowtype; v_nombre text; v_formato text;
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Acceso denegado: se requiere rol admin.';
  end if;
  if coalesce(p_cantidad,0) <= 0 then raise exception 'La cantidad debe ser mayor a cero.'; end if;
  select * into v from public.inventario_movimientos
    where id = p_movimiento_id and tipo = 'compra' for update;
  if not found then raise exception 'La compra no existe o ya fue anulada.'; end if;
  select producto,formato into v_nombre,v_formato from public.inventario_productos
    where id = p_inventario_producto_id;
  if not found then raise exception 'El producto de inventario no existe.'; end if;
  if exists (select 1 from public.inventario_movimientos where tipo='anulacion_compra' and notas='Anulación de compra '||p_movimiento_id::text) then
    raise exception 'Esta compra ya fue modificada o anulada.';
  end if;
  insert into public.inventario_movimientos(inventario_producto_id,tipo,cantidad,costo_unitario,producto_nombre,formato,notas)
  values(v.inventario_producto_id,'anulacion_compra',v.cantidad,v.costo_unitario,v.producto_nombre,v.formato,'Anulación de compra '||p_movimiento_id::text);
  insert into public.inventario_movimientos(inventario_producto_id,tipo,cantidad,costo_unitario,producto_nombre,formato,notas)
  values(p_inventario_producto_id,'compra',p_cantidad,p_costo_unitario,v_nombre,v_formato,coalesce(nullif(trim(p_notas),''),'Compra corregida')||' · Reemplaza movimiento '||p_movimiento_id::text);
end; $$;
revoke all on function public.editar_compra_inventario(uuid,uuid,numeric,numeric,text) from public, anon;
grant execute on function public.editar_compra_inventario(uuid,uuid,numeric,numeric,text) to authenticated;

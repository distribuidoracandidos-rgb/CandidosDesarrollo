-- Candido's: inventario por producto y presentación.
-- Aplicar después de las migraciones 001 a 006.

create table if not exists public.inventario_productos (
  id uuid primary key default gen_random_uuid(),
  producto text not null,
  formato text not null default 'Unidad',
  stock_actual numeric(14,3) not null default 0,
  stock_minimo numeric(14,3) not null default 0,
  actualizado_en timestamptz not null default now(),
  constraint inventario_producto_formato_unique unique (producto, formato),
  constraint inventario_stock_minimo_no_negativo check (stock_minimo >= 0)
);

create table if not exists public.inventario_movimientos (
  id uuid primary key default gen_random_uuid(),
  inventario_producto_id uuid not null references public.inventario_productos(id) on delete restrict,
  tipo text not null check (tipo in ('compra','venta','reversion_venta','ajuste_entrada')),
  cantidad numeric(14,3) not null check (cantidad > 0),
  costo_unitario numeric(14,2),
  producto_nombre text not null,
  formato text not null,
  comprobante_id uuid references public.comprobantes_ventas(id) on delete set null,
  comprobante_item_id uuid,
  notas text,
  creado_en timestamptz not null default now()
);

alter table public.inventario_movimientos add column if not exists comprobante_item_id uuid;

create index if not exists inventario_movimientos_fecha_idx on public.inventario_movimientos(creado_en desc);
create index if not exists inventario_movimientos_producto_idx on public.inventario_movimientos(inventario_producto_id, creado_en desc);
create unique index if not exists inventario_movimientos_reversion_unica_idx on public.inventario_movimientos(comprobante_item_id) where tipo = 'reversion_venta' and comprobante_item_id is not null;

alter table public.inventario_productos enable row level security;
alter table public.inventario_movimientos enable row level security;

drop policy if exists "admin gestiona inventario productos" on public.inventario_productos;
create policy "admin gestiona inventario productos" on public.inventario_productos
  for all to authenticated using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin');

drop policy if exists "admin gestiona movimientos inventario" on public.inventario_movimientos;
create policy "admin gestiona movimientos inventario" on public.inventario_movimientos
  for all to authenticated using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin');

grant select, insert, update, delete on public.inventario_productos to authenticated;
grant select, insert on public.inventario_movimientos to authenticated;

-- Edición y eliminación administrativa de fichas de clientes.
drop policy if exists "admin actualiza clientes" on public.clientes;
create policy "admin actualiza clientes" on public.clientes for update to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin');
drop policy if exists "admin elimina clientes" on public.clientes;
create policy "admin elimina clientes" on public.clientes for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'admin');
grant update, delete on public.clientes to authenticated;

-- Cada movimiento modifica el saldo de stock una sola vez.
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
  elsif new.tipo = 'venta' then v_delta := -new.cantidad;
  else raise exception 'Tipo de movimiento inválido.';
  end if;
  update public.inventario_productos
    set stock_actual = stock_actual + v_delta, actualizado_en = now()
    where id = new.inventario_producto_id;
  return new;
end; $$;

drop trigger if exists trg_aplicar_movimiento_inventario on public.inventario_movimientos;
create trigger trg_aplicar_movimiento_inventario
before insert on public.inventario_movimientos
for each row execute function public.aplicar_movimiento_inventario();

-- Las ventas nuevas descuentan stock solo si existe una referencia con nombre y presentación exactos.
create or replace function public.descontar_stock_por_venta()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_stock_id uuid; v_comprobante uuid;
begin
  select id into v_stock_id from public.inventario_productos
    where lower(trim(producto)) = lower(trim(new.producto))
      and lower(trim(formato)) = lower(trim(coalesce(new.formato,'Unidad')))
    limit 1;
  if v_stock_id is not null then
    select comprobante_id into v_comprobante from public.comprobantes_ventas_items where id = new.id;
    insert into public.inventario_movimientos(inventario_producto_id,tipo,cantidad,producto_nombre,formato,comprobante_id,comprobante_item_id,notas)
    values(v_stock_id,'venta',new.cantidad,new.producto,coalesce(new.formato,'Unidad'),v_comprobante,new.id,'Descuento automático por comprobante de venta');
  end if;
  return new;
end; $$;

drop trigger if exists trg_descontar_stock_por_venta on public.comprobantes_ventas_items;
create trigger trg_descontar_stock_por_venta
after insert on public.comprobantes_ventas_items
for each row execute function public.descontar_stock_por_venta();

-- Si se elimina un comprobante, los ítems en cascada reponen las cantidades descontadas.
create or replace function public.reponer_stock_por_borrado_venta()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_stock_id uuid; v_venta_movimiento uuid;
begin
  -- Solo revertir ventas que efectivamente descontaron stock después de activar este módulo.
  select id, inventario_producto_id into v_venta_movimiento, v_stock_id
    from public.inventario_movimientos
    where tipo = 'venta' and comprobante_item_id = old.id
    limit 1;
  if v_stock_id is not null then
    insert into public.inventario_movimientos(inventario_producto_id,tipo,cantidad,producto_nombre,formato,comprobante_item_id,notas)
    values(v_stock_id,'reversion_venta',old.cantidad,old.producto,coalesce(old.formato,'Unidad'),old.id,'Reversión automática por eliminación de comprobante')
    on conflict (comprobante_item_id) where tipo = 'reversion_venta' and comprobante_item_id is not null do nothing;
  end if;
  return old;
end; $$;

drop trigger if exists trg_reponer_stock_por_borrado_venta on public.comprobantes_ventas_items;
create trigger trg_reponer_stock_por_borrado_venta
after delete on public.comprobantes_ventas_items
for each row execute function public.reponer_stock_por_borrado_venta();

comment on table public.inventario_productos is 'Stock controlado por producto y presentación comercial.';
comment on table public.inventario_movimientos is 'Historial de entradas, salidas y reversiones de inventario.';

-- Candido's: ventas agrupadas y comprobantes internos.
-- Aplicar primero en un proyecto Supabase de desarrollo y revisar las políticas existentes.

create table if not exists public.comprobantes_ventas (
  id uuid primary key default gen_random_uuid(),
  numero bigint not null unique,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  subtotal numeric(14,2) not null check (subtotal >= 0),
  descuento numeric(14,2) not null default 0 check (descuento >= 0),
  total numeric(14,2) not null check (total >= 0),
  forma_pago text not null,
  abonado numeric(14,2) not null default 0 check (abonado >= 0),
  saldo numeric(14,2) not null default 0 check (saldo >= 0),
  notas text,
  creado_en timestamptz not null default now(),
  creado_por uuid references auth.users(id)
);

create table if not exists public.comprobantes_ventas_items (
  id uuid primary key default gen_random_uuid(),
  comprobante_id uuid not null references public.comprobantes_ventas(id) on delete cascade,
  producto text not null,
  formato text not null default 'Unidad',
  cantidad numeric(14,3) not null check (cantidad > 0),
  precio_unitario numeric(14,2) not null check (precio_unitario >= 0),
  subtotal numeric(14,2) not null check (subtotal >= 0),
  creado_en timestamptz not null default now()
);

create table if not exists public.comprobantes_ventas_secuencia (
  id boolean primary key default true check (id),
  ultimo_numero bigint not null default 0
);
insert into public.comprobantes_ventas_secuencia (id, ultimo_numero)
values (true, 0) on conflict (id) do nothing;

alter table public.comprobantes_ventas enable row level security;
alter table public.comprobantes_ventas_items enable row level security;
alter table public.comprobantes_ventas_secuencia enable row level security;

-- Los usuarios autenticados del panel pueden consultar comprobantes.
drop policy if exists "admin lee comprobantes de venta" on public.comprobantes_ventas;
create policy "admin lee comprobantes de venta" on public.comprobantes_ventas
  for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "admin lee items de comprobantes" on public.comprobantes_ventas_items;
create policy "admin lee items de comprobantes" on public.comprobantes_ventas_items
  for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

revoke all on public.comprobantes_ventas_secuencia from anon, authenticated;
revoke all on public.comprobantes_ventas from anon;
revoke all on public.comprobantes_ventas_items from anon;

grant select on public.comprobantes_ventas to authenticated;
grant select on public.comprobantes_ventas_items to authenticated;

create or replace function public.registrar_comprobante_venta(
  p_cliente_id uuid,
  p_items jsonb,
  p_descuento numeric default 0,
  p_forma_pago text default 'Efectivo',
  p_abonado numeric default 0,
  p_notas text default null
)
returns table (id uuid, numero text, creado_en timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_numero bigint;
  v_subtotal numeric(14,2);
  v_descuento numeric(14,2);
  v_total numeric(14,2);
  v_abonado numeric(14,2);
  v_creado_en timestamptz;
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Acceso denegado: se requiere un usuario con rol admin.';
  end if;
  if not exists (select 1 from public.clientes c where c.id = p_cliente_id) then
    raise exception 'El cliente indicado no existe.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta debe contener al menos un producto.';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(nombre text, formato text, cantidad numeric, precio_unitario numeric)
    where coalesce(trim(x.nombre), '') = '' or coalesce(x.cantidad, 0) <= 0 or coalesce(x.precio_unitario, -1) < 0
  ) then
    raise exception 'Hay productos con datos inválidos.';
  end if;

  select round(coalesce(sum(x.cantidad * x.precio_unitario), 0), 2)
    into v_subtotal
  from jsonb_to_recordset(p_items) as x(nombre text, formato text, cantidad numeric, precio_unitario numeric);

  v_descuento := round(coalesce(p_descuento, 0), 2);
  v_total := v_subtotal - v_descuento;
  v_abonado := round(coalesce(p_abonado, 0), 2);
  if v_descuento < 0 or v_descuento > v_subtotal then raise exception 'Descuento inválido.'; end if;
  if v_abonado < 0 or v_abonado > v_total then raise exception 'Monto abonado inválido.'; end if;
  if coalesce(trim(p_forma_pago), '') = '' then raise exception 'Indicá la forma de pago.'; end if;

  update public.comprobantes_ventas_secuencia
    set ultimo_numero = ultimo_numero + 1
    where id = true
    returning ultimo_numero into v_numero;

  insert into public.comprobantes_ventas
    (numero, cliente_id, subtotal, descuento, total, forma_pago, abonado, saldo, notas, creado_por)
  values
    (v_numero, p_cliente_id, v_subtotal, v_descuento, v_total, trim(p_forma_pago), v_abonado, v_total - v_abonado, nullif(trim(p_notas), ''), auth.uid())
  returning comprobantes_ventas.id, comprobantes_ventas.creado_en into v_id, v_creado_en;

  insert into public.comprobantes_ventas_items
    (comprobante_id, producto, formato, cantidad, precio_unitario, subtotal)
  select v_id, trim(x.nombre), coalesce(nullif(trim(x.formato), ''), 'Unidad'), x.cantidad,
         x.precio_unitario, round(x.cantidad * x.precio_unitario, 2)
  from jsonb_to_recordset(p_items) as x(nombre text, formato text, cantidad numeric, precio_unitario numeric);

  return query select v_id, lpad(v_numero::text, 7, '0'), v_creado_en;
end;
$$;

revoke all on function public.registrar_comprobante_venta(uuid, jsonb, numeric, text, numeric, text) from public, anon;
grant execute on function public.registrar_comprobante_venta(uuid, jsonb, numeric, text, numeric, text) to authenticated;

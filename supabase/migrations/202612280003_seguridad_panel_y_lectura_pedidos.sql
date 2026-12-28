-- Candido's: restringe los datos administrativos al usuario con app_metadata.role = 'admin'.
-- Los visitantes siguen pudiendo insertar pedidos desde la tienda, pero no leerlos.

-- Quitar las policies públicas de lectura que permitían consultar pedidos sin iniciar sesión.
drop policy if exists "Cualquiera puede leer pedidos" on public.pedidos;
drop policy if exists "Cualquiera puede leer items de pedido" on public.pedido_items;

alter table public.pedidos enable row level security;
alter table public.pedido_items enable row level security;

drop policy if exists "admin lee pedidos" on public.pedidos;
create policy "admin lee pedidos" on public.pedidos
  for select to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin lee items de pedido" on public.pedido_items;
create policy "admin lee items de pedido" on public.pedido_items
  for select to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

-- Reemplazar las policies permisivas de clientes y ventas por permisos solo admin.
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('clientes', 'ventas_clientes')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "admin gestiona clientes" on public.clientes
  for all to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

create policy "admin gestiona ventas clientes" on public.ventas_clientes
  for all to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

-- Privilegios SQL además de RLS: el público puede crear pedidos, pero no leerlos.
revoke select on public.pedidos, public.pedido_items from anon;
grant select on public.pedidos, public.pedido_items to authenticated;

-- Los datos de clientes y ventas tampoco deben estar disponibles para visitantes.
revoke all on public.clientes, public.ventas_clientes from anon;
grant select, insert, update, delete on public.clientes, public.ventas_clientes to authenticated;

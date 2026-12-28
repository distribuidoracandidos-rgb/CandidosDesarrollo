-- Permite asociar pedidos de la tienda con clientes de Clientes y Ventas.
-- Ejecutar después de las migraciones 001 a 005.

alter table public.pedidos
  add column if not exists cliente_id uuid references public.clientes(id) on delete set null;

create index if not exists pedidos_cliente_id_idx
  on public.pedidos(cliente_id)
  where cliente_id is not null;

comment on column public.pedidos.cliente_id is
  'Cliente de la cartera administrativa asociado al pedido realizado en la tienda.';

-- El administrador puede asociar o cambiar el cliente del pedido.
drop policy if exists "admin vincula cliente pedido" on public.pedidos;
create policy "admin vincula cliente pedido" on public.pedidos
  for update to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

grant update (cliente_id) on public.pedidos to authenticated;

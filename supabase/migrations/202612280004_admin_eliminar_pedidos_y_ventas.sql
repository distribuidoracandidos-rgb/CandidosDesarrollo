-- Candido's: permitir eliminación administrativa de pedidos de prueba y registros de venta.
-- Solo el usuario autenticado con app_metadata.role = 'admin' puede borrar.

drop policy if exists "admin elimina pedidos" on public.pedidos;
create policy "admin elimina pedidos" on public.pedidos
  for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin elimina items de pedido" on public.pedido_items;
create policy "admin elimina items de pedido" on public.pedido_items
  for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin elimina comprobantes" on public.comprobantes_ventas;
create policy "admin elimina comprobantes" on public.comprobantes_ventas
  for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin elimina items de comprobantes" on public.comprobantes_ventas_items;
create policy "admin elimina items de comprobantes" on public.comprobantes_ventas_items
  for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

grant delete on public.pedidos, public.pedido_items,
  public.comprobantes_ventas, public.comprobantes_ventas_items,
  public.ventas_clientes to authenticated;

-- Permitir registrar cobros posteriores en comprobantes ya emitidos.
drop policy if exists "admin actualiza cobros" on public.comprobantes_ventas;
create policy "admin actualiza cobros" on public.comprobantes_ventas
  for update to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');
grant update (abonado, saldo) on public.comprobantes_ventas to authenticated;

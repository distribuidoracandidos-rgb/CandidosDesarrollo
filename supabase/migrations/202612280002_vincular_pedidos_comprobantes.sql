-- Vincula cada comprobante interno con el pedido que lo originó.
-- Ejecutar en Supabase SQL Editor después de la migración de comprobantes.

alter table public.comprobantes_ventas
  add column if not exists pedido_id uuid references public.pedidos(id) on delete set null;

create unique index if not exists comprobantes_ventas_pedido_id_unico
  on public.comprobantes_ventas(pedido_id)
  where pedido_id is not null;

comment on column public.comprobantes_ventas.pedido_id is
  'Pedido del sitio web que dio origen a este comprobante interno.';

-- Permitir al administrador vincular un comprobante ya emitido con su pedido.
drop policy if exists "admin vincula comprobantes con pedidos" on public.comprobantes_ventas;
create policy "admin vincula comprobantes con pedidos"
  on public.comprobantes_ventas
  for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant update (pedido_id) on public.comprobantes_ventas to authenticated;

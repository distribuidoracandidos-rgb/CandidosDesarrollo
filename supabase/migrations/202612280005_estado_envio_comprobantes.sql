-- Registrar cuándo se compartió el comprobante asociado a un pedido web.
-- Solo el administrador autenticado puede actualizar estos campos.

alter table public.comprobantes_ventas
  add column if not exists enviado_en timestamptz,
  add column if not exists envio_medio text;

alter table public.comprobantes_ventas
  drop constraint if exists comprobantes_ventas_envio_medio_check;
alter table public.comprobantes_ventas
  add constraint comprobantes_ventas_envio_medio_check
  check (envio_medio is null or envio_medio in ('Foto', 'PDF'));

grant update (enviado_en, envio_medio) on public.comprobantes_ventas to authenticated;

-- La política "admin actualiza cobros" de la migración 004 ya limita UPDATE
-- al usuario autenticado con app_metadata.role = 'admin'.

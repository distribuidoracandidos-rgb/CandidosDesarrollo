-- Eliminación transaccional de comprobantes Candido's.
-- Primero elimina los ítems para ejecutar la reposición automática de stock;
-- luego elimina el comprobante. El número no se reutiliza.

create or replace function public.eliminar_comprobante_venta(p_comprobante_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Acceso denegado: se requiere rol admin.';
  end if;

  if not exists (
    select 1 from public.comprobantes_ventas
    where id = p_comprobante_id
    for update
  ) then
    raise exception 'El comprobante no existe o ya fue eliminado.';
  end if;

  -- El trigger AFTER DELETE de los ítems repone únicamente el stock
  -- que efectivamente se había descontado al emitir esa venta.
  delete from public.comprobantes_ventas_items
  where comprobante_id = p_comprobante_id;

  delete from public.comprobantes_ventas
  where id = p_comprobante_id;
end;
$$;

revoke all on function public.eliminar_comprobante_venta(uuid) from public, anon;
grant execute on function public.eliminar_comprobante_venta(uuid) to authenticated;

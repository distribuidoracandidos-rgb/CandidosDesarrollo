-- En lugar de borrar clientes con operaciones asociadas, se archivan.
-- Esto conserva comprobantes, ventas históricas y pedidos vinculados.
alter table public.clientes add column if not exists archivado boolean not null default false;
create index if not exists clientes_archivados_nombre_idx on public.clientes(archivado,nombre);

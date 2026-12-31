-- 1) Historial de pagos parciales (la suma y el saldo se actualizan juntos).
create table if not exists pagos_venta (
  id uuid primary key default gen_random_uuid(),
  comprobante_id uuid not null references comprobantes_ventas(id) on delete cascade,
  monto numeric not null check (monto > 0),
  creado_en timestamptz not null default now()
);
-- 2) Costos de compra, para calcular ganancia y ROI reales.
create table if not exists costos_productos (
  producto text not null, formato text not null, costo numeric not null,
  primary key (producto, formato)
);
alter table pagos_venta enable row level security;
alter table costos_productos enable row level security;
create policy "admin pagos" on pagos_venta for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "admin costos" on costos_productos for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function registrar_cobro(p_comprobante_id uuid, p_monto numeric)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update comprobantes_ventas set abonado = coalesce(abonado,0) + p_monto, saldo = total - (coalesce(abonado,0) + p_monto)
  where id = p_comprobante_id and p_monto > 0 and coalesce(abonado,0) + p_monto <= total;
  if not found then raise exception 'Monto no válido o sin permiso'; end if;
  insert into pagos_venta (comprobante_id, monto) values (p_comprobante_id, p_monto);
end $$;

insert into costos_productos (producto, formato, costo) values
  ('Melbourne','Cartón',13200),
  ('Melbourne','Caja',330000),
  ('Milenio Rojo','Cartón',17480),
  ('Milenio Rojo','Caja',437000),
  ('Milenio Verde','Cartón',17480),
  ('Milenio Verde','Caja',437000),
  ('Milenio Convertible','Cartón',20280),
  ('Milenio Convertible','Caja',507000),
  ('Milenio Convertible Sandia','Cartón',20280),
  ('Milenio Convertible Sandia','Caja',507000),
  ('Milenio Convertible Menta','Cartón',20280),
  ('Milenio Convertible Menta','Caja',507000),
  ('Mill','Cartón',13200),
  ('Mill','Caja',330000),
  ('Mill Convertible','Cartón',14600),
  ('Mill Convertible','Caja',365000),
  ('Golden KS Rojo','Cartón',8600),
  ('Golden KS Rojo','Caja',215000),
  ('Golden KS Verde','Cartón',8600),
  ('Golden KS Verde','Caja',215000),
  ('Golden KS Azul','Cartón',8600),
  ('Golden KS Azul','Caja',215000),
  ('Golden KS Violeta','Cartón',8600),
  ('Golden KS Violeta','Caja',215000),
  ('Golden Convertible','Cartón',13600),
  ('Golden Convertible','Caja',340000),
  ('Red Point','Cartón',14560),
  ('Red Point','Caja',364000),
  ('Master KS','Cartón',12400),
  ('Master KS','Caja',310000),
  ('Kiel','Cartón',11520),
  ('Kiel','Caja',288000),
  ('GO','Cartón',7800),
  ('GO','Caja',195000),
  ('CJ','Cartón',8000),
  ('CJ','Caja',200000),
  ('Liverpool Rojo','Cartón',12400),
  ('Liverpool Rojo','Caja',310000),
  ('Liverpool Verde','Cartón',12400),
  ('Liverpool Verde','Caja',310000),
  ('Liverpool Azul','Cartón',12400),
  ('Liverpool Azul','Caja',310000),
  ('Liverpool Convertible','Cartón',14800),
  ('Liverpool Convertible','Caja',370000),
  ('Pier Rojo','Cartón',12400),
  ('Pier Rojo','Caja',310000),
  ('Pier Verde','Cartón',12400),
  ('Pier Verde','Caja',310000),
  ('Dolchester','Cartón',12400),
  ('Dolchester','Caja',310000),
  ('Corona','Cartón',12400),
  ('Corona','Caja',310000),
  ('Pablo Emilio','Cartón',8000),
  ('Pablo Emilio','Caja',200000),
  ('Las Hojas','Caja',453000),
  ('Las Hojas','Bulto',45500),
  ('Cuatro Leguas','Caja',544000),
  ('Cuatro Leguas','Bulto',55000),
  ('Van Kiff Native','Bulto',33000),
  ('Van Kiff Native','Caja',330000),
  ('Van Kiff American','Bulto',33000),
  ('Van Kiff American','Caja',330000),
  ('Tabaco Lebonn','Caja',422500),
  ('Tabaco Lebonn','Bulto',43000),
  ('Cerrito Original','Bulto',70000),
  ('Sedas Rojo','Bulto',11000),
  ('Sedas Negro','Bulto',21300),
  ('Filtros Organico','Bulto',1610),
  ('Filtros Organico','Caja',16100),
  ('Filtros Slim','Bulto',1750),
  ('Filtros Slim','Caja',86900),
  ('Filtros Regular','Bulto',1300),
  ('Filtros Regular','Caja',39000),
  ('Filtros Virginia','Bulto',2020),
  ('Filtros Virginia','Caja',20200),
  ('Lampara LED 7W','Blister',4000),
  ('Lampara LED 7W','Caja',37700),
  ('Lampara LED 10W','Blister',4000),
  ('Lampara LED 10W','Caja',39100),
  ('Lampara LED 12W','Blister',4500),
  ('Lampara LED 12W','Caja',44500),
  ('Lampara LED 15W','Blister',5500),
  ('Lampara LED 15W','Caja',54300),
  ('Termos 1L','Unidad',30000),
  ('Repelente','Caja',33600),
  ('Repelente','Unidad',2800),
  ('Triple Accion 90g','Caja',270000),
  ('Maquina Prestobarba','Caja',560000),
  ('ATR Blanco','Caja',20000),
  ('ATR Negro','Caja',20000),
  ('River / Boca','Caja',21000),
  ('Maradona Blanco','Caja',11500),
  ('Maradona Negro','Caja',11500),
  ('Fernet Branca 750ml','Caja',186000),
  ('Fernet Branca 750ml','Botella',15500),
  ('Gin','Caja',90000),
  ('Coca Cola 1.5l','Pack',27000),
  ('Coca Cola 1.5l','Botella',4500),
  ('Guaymallen Negro','Caja',10500),
  ('Guaymallen Blanco','Caja',10500),
  ('Guaymallen Fruta','Caja',10500),
  ('Garrapiñada 120g','Unidad',960)
on conflict (producto, formato) do update set costo = excluded.costo;

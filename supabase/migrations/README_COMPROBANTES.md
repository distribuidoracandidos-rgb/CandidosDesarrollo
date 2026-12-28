# Activación de comprobantes de venta

Esta mejora agrega ventas agrupadas en dos tablas nuevas y conserva `ventas_clientes` como historial de registros anteriores. No modifica ni elimina datos de las tablas existentes.

## Antes de aplicar

1. Hacer un backup de Supabase.
2. Confirmar que `public.clientes.id` es de tipo `uuid` (la migración lo referencia como UUID).
3. Probar primero en un proyecto Supabase de desarrollo.
4. Revisar las políticas RLS y confirmar que solo los usuarios autorizados pueden iniciar sesión en el panel administrativo.

Consulta de verificación:

```sql
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'clientes'
  and column_name = 'id';
```

## Aplicación

Ejecutar `202612280001_comprobantes_ventas.sql` desde el SQL Editor de Supabase, únicamente después de verificar el tipo de `clientes.id` y las políticas de acceso.

La función `registrar_comprobante_venta` exige una sesión autenticada, valida importes y productos, genera un número correlativo bajo bloqueo transaccional y guarda cabecera e ítems en una sola transacción.

## Prueba funcional

- Crear una venta de prueba con dos o más productos.
- Probar descuento cero y descuento positivo.
- Probar pago total y pago parcial.
- Abrir nuevamente el comprobante desde el historial.
- Imprimir o guardar como PDF.
- Confirmar que un usuario sin sesión no puede consultar ni registrar comprobantes.

El comprobante es interno y no reemplaza una factura fiscal.

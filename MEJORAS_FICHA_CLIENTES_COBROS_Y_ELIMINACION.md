# Candido's · Mejoras de clientes, cobros y eliminación

## Cambios incluidos

- La ficha individual del cliente (`/admin/clientes/:id`) usa el mismo fondo grafito mate, tarjetas oscuras, acentos amarillos y verdes del panel general. Se amplía a todo el ancho y adapta el contenido a celular.
- La ficha muestra total registrado, dinero cobrado y saldo pendiente.
- Los comprobantes muestran su estado: pendiente de cobro, parcialmente cobrado o cobrado.
- Se agrega **Registrar cobro** para cargar el importe acumulado realmente recibido. Se admiten cobros parciales.
- Las ventas nuevas y los comprobantes emitidos desde pedidos web parten con $0 cobrado. No se consideran dinero recibido hasta registrar el cobro.
- Se puede eliminar un pedido recibido desde la web. Si ya tenía comprobante, el comprobante se conserva y queda desvinculado del pedido.
- Se pueden eliminar comprobantes/ventas manuales y registros históricos antiguos desde la ficha del cliente.
- El panel general separa ventas registradas, dinero cobrado y pendiente de cobro.

## Migración Supabase

Ejecutar una sola vez el archivo:

`supabase/migrations/202612280004_admin_eliminar_pedidos_y_ventas.sql`

La migración agrega permisos de eliminación y actualización de cobros exclusivamente para usuarios autenticados cuyo `app_metadata.role` sea `admin`. No borra datos existentes.

## Importante sobre datos anteriores

Los comprobantes anteriores conservan sus importes de `abonado` y `saldo`. Si el dato anterior no representa lo efectivamente cobrado, abrí el comprobante desde la ficha del cliente y usá **Registrar cobro** para corregir el total acumulado recibido.

Los registros históricos de `ventas_clientes` no tienen un campo de cobro en el esquema actual; por prudencia se muestran como pendientes de cobro hasta que se migren o concilien manualmente.

## Prueba recomendada

1. Ejecutar la migración SQL.
2. Entrar como administrador.
3. Abrir un cliente y verificar la ficha en PC y celular.
4. Crear una venta nueva sin ingresar dinero: debe quedar pendiente.
5. Usar Registrar cobro para cargar un pago parcial y luego el total.
6. Eliminar un pedido de prueba y comprobar que se elimina de Pedidos recibidos.
7. Eliminar un comprobante de prueba desde la ficha del cliente.

No se cambió el proceso de autenticación ni se modificaron las tablas de pedidos o productos.

## Complemento: estado y envío de comprobantes en pedidos recibidos
Consultar `MEJORAS_ESTADO_ENVIO_PEDIDOS.md` y ejecutar también la migración `202612280005_estado_envio_comprobantes.sql`.

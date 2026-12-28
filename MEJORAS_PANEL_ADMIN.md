# Candido's — rediseño del panel de administración

## Qué cambia
- Se conserva el ingreso privado por `/admin/login`; el acceso desde el botón Ingresar solicita credenciales.
- El panel vuelve a ser un tablero de gestión con indicadores separados: facturación mensual, ventas del día, ventas de la semana y ticket promedio.
- Accesos directos independientes para Pedidos recibidos y Clientes y ventas.
- Fondo grafito mate, superficies gris cálido y acentos amarillos/oliva, manteniendo la identidad visual de Candido's.
- Se agregan resumen de movimiento semanal, ranking de productos y totales históricos.
- La pantalla de pedidos usa el mismo tema visual.
- En cada pedido, los productos, cantidades y precios se toman de `pedido_items`. El botón genera el comprobante interno y una imagen JPG liviana para compartir. Si el registro del pedido trae nombre/teléfono, se precargan; si no, se solicita el nombre para identificar al cliente.

## Antes de publicar
1. Reemplazar el proyecto por este ZIP y ejecutar `npm install` si corresponde.
2. Ejecutar en Supabase SQL Editor la migración `supabase/migrations/202612280002_vincular_pedidos_comprobantes.sql` para vincular el pedido con su comprobante y evitar duplicados.
3. Verificar en el sitio: Ingresar → credenciales → panel; Pedidos recibidos → seleccionar pedido → generar comprobante; Clientes y ventas.

No se modificaron las tablas originales de pedidos ni se eliminó información. El código del panel consulta comprobantes, pedidos y sus ítems existentes.

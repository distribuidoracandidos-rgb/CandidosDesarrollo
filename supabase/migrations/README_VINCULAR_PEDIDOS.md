# Vincular pedidos y comprobantes

Para activar la emisión de comprobantes desde un pedido y mantener el vínculo entre ambos, ejecutar en Supabase SQL Editor el archivo `202612280002_vincular_pedidos_comprobantes.sql`.

La migración agrega una columna opcional `pedido_id` a `comprobantes_ventas` y evita que un mismo pedido quede asociado a más de un comprobante. No modifica pedidos ni comprobantes existentes.

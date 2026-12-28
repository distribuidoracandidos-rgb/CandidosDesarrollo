# Cambios de Candido's: ventas y comprobantes

## Cambios incluidos
- La pantalla de detalle del cliente permite armar una venta con varios productos del catálogo.
- Se conserva la carga manual de productos que no están en el catálogo.
- Se calculan subtotal, descuento, total, monto abonado y saldo pendiente.
- La venta se registra como una operación agrupada con cabecera e ítems.
- Se genera un número correlativo y se puede volver a abrir el comprobante desde el historial.
- El comprobante incluye cliente, fecha, productos, cantidades, precios, forma de pago, abonado y saldo.
- Se agregaron acciones para imprimir/guardar PDF y compartir un resumen por WhatsApp.
- Los registros anteriores de `ventas_clientes` siguen visibles como historial antiguo, sin inventarles un número de comprobante.

## Archivos modificados
- `src/pages/AdminClienteDetalle.jsx`
- `src/styles/Admin.css`

## Archivos nuevos
- `supabase/migrations/202612280001_comprobantes_ventas.sql`
- `supabase/migrations/README_COMPROBANTES.md`
- `CAMBIOS_VENTAS_COMPROBANTES.md`

## Importante antes de publicar
La interfaz requiere aplicar la migración SQL en Supabase. No se ejecutó contra tu proyecto, no se modificó tu base de datos ni se desplegó el sitio.

Antes de aplicar la migración, verificar que `clientes.id` sea UUID y revisar las políticas de acceso. Hacer backup y probar en desarrollo primero.

## Validación realizada
- Se verificó la sintaxis JSX/JavaScript de la pantalla modificada mediante el compilador TypeScript.
- No se pudo ejecutar el build de Vite en este entorno porque la instalación de dependencias no terminó.

## Panel unificado y pedidos conectados

- El botón Ingresar de la página principal abre el login; con sesión iniciada muestra Panel.
- `/admin` concentra accesos e indicadores de ventas.
- Pedidos recibidos permite seleccionar un pedido y usar sus productos/cantidades/precios para emitir el comprobante.
- El comprobante se genera como imagen JPG para compartir desde dispositivos compatibles o descargarlo.
- Para guardar la relación entre pedido y comprobante, ejecutar también `supabase/migrations/202612280002_vincular_pedidos_comprobantes.sql`.

Nota: el checkout actual no almacena nombre ni teléfono del comprador en el pedido. Por eso, al emitir el comprobante desde el panel se solicita el nombre y, opcionalmente, teléfono. Los productos, cantidades y precios sí se completan desde el pedido.

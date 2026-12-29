# Candido's Administración — mejoras de identidad, clientes, comprobantes e inventario

## Cambios de interfaz
- Encabezado de administración con marca Candido's en alto contraste, acento amarillo y título de sección visible.
- Accesos nuevos desde el dashboard: Comprobantes emitidos e Inventario y stock.
- Formularios de venta con fondos, bordes y controles de mayor contraste para que los campos blancos se distingan del panel.
- Formularios de clientes con edición de nombre, teléfono, dirección y notas.
- En pedidos web se puede corregir nombre, teléfono y dirección antes de emitir; si se vincula un cliente existente, los datos editados se guardan en su ficha.
- Desde Clientes y ventas se puede eliminar un cliente. La confirmación advierte que también se borrarán sus comprobantes y registros históricos de ventas; pedidos web vinculados quedan sin cliente asociado.

## Comprobantes
- Nuevo módulo con historial completo, búsqueda y filtros por enviados / pendientes.
- Permite marcar o actualizar medio y fecha de envío.
- Eliminar un comprobante elimina sus ítems y deja de contarlo en los indicadores. La numeración secuencial no se reutiliza para evitar duplicados.
- Si la venta había descontado stock desde la activación del inventario, la eliminación genera una reversión automática.

## Inventario
- Nuevo módulo de stock por producto y presentación.
- Las compras se registran manualmente con cantidad, stock mínimo, costo unitario opcional y observaciones.
- Las ventas nuevas descuentan automáticamente solo si existe una fila de inventario con el mismo nombre de producto y presentación.
- El módulo muestra stock actual, alertas de reposición y últimos movimientos.
- Las ventas anteriores a la activación del inventario no se descuentan retroactivamente. Cargar el stock inicial o la primera compra para comenzar el control.

## Migración requerida
Ejecutar `supabase/migrations/202612280007_inventario_y_movimientos.sql` en Supabase SQL Editor después de las migraciones 001 a 006.

## Importante sobre las unidades
El stock se lleva por presentación comercial: por ejemplo, Producto X + Caja es distinto de Producto X + Cartón. El descuento automático exige que producto y presentación coincidan con los registrados en inventario. No se convierten unidades ni se deducen equivalencias automáticamente.

## Actualización técnica acumulada (migraciones 008 y 009)

- La migración `202612280008_ajustes_comprobantes_inventario.sql` admite `Foto`, `PDF` y `WhatsApp` como medios de envío; sincroniza la secuencia con el mayor comprobante ya emitido; agrega operaciones seguras para editar/anular compras mediante movimientos compensatorios; y habilita la baja administrativa de movimientos bajo RLS.
- La migración `202612280009_archivar_clientes.sql` agrega el campo `archivado`. El botón de la lista pasa a archivar clientes en lugar de borrarlos, preservando comprobantes y ventas históricas.
- El formulario de inventario consulta el catálogo compartido de Google Sheets, sugiere coincidencias y permite elegir presentaciones con precios de venta como referencia. El costo real de compra sigue siendo ingresado manualmente.
- La edición de compras no modifica el movimiento original: anula el efecto de stock y registra una nueva compra en una sola función SQL.

**Importante:** ejecutar las migraciones 008 y 009 después de 001–007. No se debe desplegar el frontend nuevo antes de aplicar ambas migraciones. La compilación aún requiere validación; el entorno local no tiene Vite disponible y `npm ci` no terminó dentro del tiempo de ejecución disponible.

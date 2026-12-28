# Mejoras del panel administrativo

## Cambios incluidos
- Encabezado de administración con texto claro y acento amarillo para mejorar el contraste.
- Informe mensual seleccionable por período.
- Exportación del informe a PDF mediante la opción de imprimir/guardar como PDF del navegador. Incluye indicadores, explicación, comparación mensual, proyección estimada y recomendaciones.
- Exportación a Excel 97-2003 XML (`.xls`), compatible con Microsoft Excel y LibreOffice. Incluye resultados, operaciones individuales, cobros, saldos, variación y proyecciones para los próximos tres meses.
- Descuento automático del 10% exclusivamente cuando la forma de pago es Efectivo. No se acumula con descuentos manuales; el campo de descuento manual se reemplaza por el cálculo automático. Para otras formas de pago el descuento es 0%.
- En Pedidos recibidos se puede elegir un cliente existente de Clientes y Ventas. Si no se elige uno, el sistema intenta encontrarlo por teléfono/nombre y, si no existe, crea el cliente. El pedido y el comprobante quedan vinculados al mismo cliente.

## Migración nueva
Ejecutar `supabase/migrations/202612280006_clientes_compartidos_y_vinculo_pedidos.sql` en Supabase SQL Editor después de las migraciones 001 a 005. Agrega `pedidos.cliente_id` y permite al administrador actualizar ese vínculo.

## Criterios de cálculo
- El descuento se calcula sobre el subtotal de productos: subtotal × 10% cuando forma de pago es exactamente `Efectivo`.
- Transferencia, Mercado Pago, Tarjeta, Cuenta corriente y Mixto no reciben el descuento.
- Las proyecciones son estimaciones simples basadas en la variación contra el mes anterior y limitadas a ±50% por período. No son ventas confirmadas.
- El informe se basa en comprobantes registrados en el sistema; no incorpora operaciones que no se hayan cargado.

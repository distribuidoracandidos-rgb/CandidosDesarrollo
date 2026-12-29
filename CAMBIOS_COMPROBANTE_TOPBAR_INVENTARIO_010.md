# Correcciones acumuladas Candido's

## Cambios incluidos
- Barra superior: horario y aviso de que sábados y domingos no se realizan envíos quedan centrados; el acceso a WhatsApp queda a la izquierda en escritorio y debajo en móvil.
- Comprobante: el botón de WhatsApp ahora genera una imagen PNG del mismo elemento visual del comprobante (incluyendo logo y QR) y usa el mecanismo nativo de compartir archivos cuando el navegador lo admite. En navegadores que no admiten adjuntar archivos, descarga la imagen y abre WhatsApp para que se adjunte manualmente.
- Eliminación de comprobantes: se cambió a una función RPC transaccional que elimina primero los ítems, dispara la reposición automática del stock descontado y luego elimina el comprobante. El número correlativo no se reutiliza.
- Inventario: al anular una compra, se conserva el registro compensatorio en la base por trazabilidad, pero tanto la compra anulada como su movimiento de anulación dejan de mostrarse en “Últimos movimientos”. El stock sí se corrige.

## Paso obligatorio en Supabase
Antes de probar la eliminación de comprobantes, ejecutar en Supabase > SQL Editor el archivo:
`supabase/migrations/202612290010_eliminar_comprobante_seguro.sql`

No ejecutar reset ni borrar migraciones. Esta migración agrega únicamente la función segura de eliminación transaccional.

## Validación
Se intentó `npm run build`, pero el entorno no tiene Vite instalado. `npm ci` no terminó dentro del tiempo disponible. Por eso no se afirma que la compilación esté validada. En el proyecto local, ejecutar `npm install` y luego `npm run build` antes de publicar.

# Candido's — Estado y envío de comprobantes en pedidos recibidos

## Cambios
- Los pedidos muestran un estado persistente: **Sin comprobante**, **Comprobante listo · pendiente de envío** o **Comprobante enviado**.
- Cada estado tiene un resaltado distinto en la lista.
- Cuando un pedido ya tiene comprobante, se puede compartir como foto JPG o como PDF.
- En celulares y navegadores compatibles se abre el menú nativo para compartir el archivo. En otros equipos se descarga el archivo y se abre WhatsApp para adjuntarlo manualmente.
- Después de enviarlo, se usa **Marcar como enviado**. Se registra fecha y formato (Foto/PDF) en Supabase, y el estado queda guardado al volver a entrar.

## Migración necesaria
Ejecutar una sola vez en Supabase SQL Editor el archivo:
`supabase/migrations/202612280005_estado_envio_comprobantes.sql`

La migración agrega `enviado_en` y `envio_medio` a `comprobantes_ventas`. La actualización sigue protegida por la política de administrador creada en la migración 004.

## Aclaración de WhatsApp
La aplicación prepara el archivo y abre el mecanismo de compartir. No puede comprobar que el destinatario lo recibió ni detectar con certeza que se eligió WhatsApp. Por eso, el usuario confirma el envío con **Marcar como enviado** después de adjuntarlo/enviarlo.

## Formatos
- Foto: JPG generado desde el comprobante.
- PDF: PDF descargable/compartible generado a partir de la misma imagen del comprobante.

El comprobante sigue siendo interno y no fiscal.

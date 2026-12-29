# Cambios del comprobante Candido's

Base utilizada: `CandidosDesarrollo_panel_admin_actualizado.zip` (versión anterior al ZIP defectuoso).

## Cambios incluidos
- Se agregó el logo original en `public/candido-logo.jpg`.
- Se agregó el QR original de Instagram en `public/instagram-qr.jpg`.
- El comprobante emitido desde Pedidos ahora genera PDF con logo arriba a la izquierda, QR abajo a la derecha y enlace web.
- El enlace de la web se incluye como anotación URI real en el PDF, para que sea clickeable.
- El comprobante abierto desde el detalle del cliente muestra logo, QR y enlace clickeable; al usar Imprimir / Guardar PDF, el enlace se conserva como vínculo del navegador.
- Se quitó el botón Ingresar de la barra superior y se conserva el del encabezado para evitar duplicados.
- No se modificaron tablas, migraciones ni funciones de Supabase.

## Verificación
- Se verificó sintaxis/transpilación JSX de todos los archivos JS/JSX: sin errores de sintaxis.
- No se pudo completar `npm ci` en el entorno de trabajo; por eso no se pudo ejecutar `npm run build` (Vite no quedó instalado). Ejecutar `npm ci` y `npm run build` localmente antes de publicar.

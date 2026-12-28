# Corrección del acceso administrativo

## Flujo esperado
1. El botón **Ingresar** de la barra superior abre `/admin/login?reauth=1`.
2. Ese acceso cierra una sesión anterior para volver a solicitar email y contraseña.
3. La autenticación valida que `app_metadata.role` sea `admin`.
4. Si las credenciales son correctas, abre `/admin`, un panel privado con accesos a:
   - Pedidos recibidos (`/pedidos-recibidos`).
   - Clientes y ventas (`/admin/clientes`).
5. Las rutas de pedidos y administración siguen detrás de `ProtectedRoute`.

## Importante
- No se modificó el esquema ni las políticas de Supabase en esta corrección.
- Esta corrección de frontend no migra ni elimina pedidos.
- Para desplegar, reemplazá el código del proyecto por el contenido de este ZIP y publicá una nueva versión en Vercel.
- La compilación no pudo verificarse en este entorno porque no están instaladas las dependencias de Node (`vite: not found`). Ejecutá `npm install` y `npm run build` antes de publicar.

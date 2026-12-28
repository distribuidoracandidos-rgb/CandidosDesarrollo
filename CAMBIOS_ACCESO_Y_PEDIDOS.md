# Candido's – Corrección de acceso y lectura de pedidos

## Cambios incluidos
- El botón **Ingresar** de la barra superior abre `/admin/login`.
- El login acepta únicamente una cuenta cuyo `app_metadata.role` sea `admin`.
- Las rutas privadas comprueban sesión y rol admin.
- La pantalla de pedidos ya no oculta errores de Supabase: muestra el motivo y permite reintentar.
- Se agregó una migración para que el administrador pueda leer pedidos históricos y sus ítems, mientras que los visitantes conservan únicamente la capacidad de insertar pedidos desde la tienda.
- La migración restringe también las tablas `clientes` y `ventas_clientes` al rol admin.

## Paso obligatorio en Supabase
Antes de publicar esta versión, abrir **Supabase → SQL Editor**, pegar y ejecutar el contenido de:

`supabase/migrations/202612280003_seguridad_panel_y_lectura_pedidos.sql`

La migración cambia permisos de lectura. No elimina pedidos ni clientes.

## Prueba después de aplicar
1. Abrir la web pública.
2. Tocar **Ingresar**.
3. Iniciar sesión con la cuenta administradora.
4. Entrar a `/pedidos-recibidos` y comprobar que aparezcan los pedidos previos.
5. Abrir una ventana incógnito y comprobar que `/admin/clientes` y `/pedidos-recibidos` redirijan al login.

Si los pedidos no aparecen luego de aplicar la migración, revisar el mensaje de error visible en la pantalla. Eso permitirá identificar si hay un nombre de columna distinto, una tabla diferente o si los pedidos antiguos están almacenados en otro proyecto de Supabase.

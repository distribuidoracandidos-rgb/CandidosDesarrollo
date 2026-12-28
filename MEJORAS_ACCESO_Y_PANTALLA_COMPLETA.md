# Correcciones de acceso y pantalla completa

- Al entrar por el botón **Ingresar**, se cierra una sesión administrativa anterior y se muestra el formulario de email y contraseña. La autenticación sigue validando `app_metadata.role === admin`.
- Se corrigió la causa de las franjas blancas: `.admin-page` imponía `max-width: 900px` y centraba el contenedor. La página Pedidos recibidos ahora anula esa restricción y ocupa el ancho completo.
- Se amplió el área operativa en escritorio y se mantiene el apilado adaptable en móvil.
- No se modificó Supabase, las tablas, los pedidos ni las migraciones.

## Prueba
1. Reemplazar el proyecto y desplegar.
2. Abrir la tienda y tocar **Ingresar**: debe mostrar email y contraseña.
3. Ingresar una vez: debe abrir el dashboard.
4. Abrir **Pedidos recibidos**: el fondo grafito debe llegar de borde a borde, sin márgenes blancos laterales.

# Mejoras de pantalla completa y acceso

## Qué cambia
- Pedidos recibidos ocupa todo el ancho disponible, con lista y detalle en columnas amplias; en móvil se apila.
- Clientes y ventas ocupa todo el ancho, con fondo grafito mate y tarjetas en gris cálido/oliva/amarillo, en línea con el panel general.
- El acceso de la barra superior ya no fuerza un cierre de sesión mediante `reauth=1`. Si la sesión admin sigue activa, entra al panel; si no, solicita email y contraseña una sola vez.
- La inicialización de AuthContext usa el evento INITIAL_SESSION de Supabase para evitar la carrera entre getSession y el listener.
- No se modificaron tablas, RLS, pedidos ni funciones SQL.

## Prueba recomendada
1. Reemplazar el código del proyecto y desplegar en Vercel.
2. Abrir una ventana privada y tocar Ingresar: debe pedir email y contraseña una vez.
3. Ya dentro, abrir Pedidos recibidos y Clientes y ventas: ambos deben ocupar el ancho disponible y conservar el tema oscuro mate.
4. Salir y volver a tocar Ingresar: debe solicitar credenciales nuevamente.

No se requiere ejecutar SQL.

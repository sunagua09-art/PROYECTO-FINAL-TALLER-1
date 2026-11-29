# Estructura del frontend

- core: modelos globales y servicio singleton de autenticación; guards e interceptors reservados.
- shared: header, sidebar, datos de navegación y carpetas para directivas, pipes y UI.
- features/auth/login: formulario modal de autenticación.
- features/dashboard: dashboard y tarjeta de módulo en sus propias carpetas.
- layout/main-layout: shell principal que coordina menú, dashboard y modal.
- layout/auth-layout: reservado para una futura página de autenticación.

El acceso sigue siendo modal y la pantalla principal conserva su composición actual. app.routes.ts se mantiene como tabla principal sin rutas: no existen páginas navegables independientes todavía. AuthService permanece en core porque también mantiene la sesión global. Los nombres students y tuempresa del documento son ejemplos; se conserva el dominio actual.

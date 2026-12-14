# Tasks 001: Autenticación del administrador

**Plan:** [`plan.md`](plan.md) · Se hace **una tarea por vez**: se explica, se implementa, el usuario la revisa, se corren los tests y se tilda.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px

## Backend

- [x] **T01: Dependencias de seguridad.** Agregar `spring-boot-starter-security-oauth2-resource-server` y `spring-boot-starter-security-test` al `pom.xml`. Confirmar que existen para Boot 4.2. Al agregarlas, Spring bloquea todo por defecto, y en esta tarea se ve qué pasa con los tests que ya existen.
- [x] **T02: Configuración y variables.** Sumar `blest.jwt.*` y `blest.admin.*` en `application.yml`, valores de dev en `application-dev.yml`, propiedades de test y las variables nuevas en `.env.example`. Crear `JwtProperties`.
- [x] **T03: Migración de la tabla.** `V1__crear_tabla_usuario_admin.sql`. 🧪 El contexto arranca con Testcontainers y Flyway aplica la V1.
- [x] **T04: Entidad y repositorio.** `UsuarioAdmin` + `UsuarioAdminRepository.findByEmail`. 🧪 Test del repositorio contra Postgres real.
- [x] **T05: `SecurityConfig`.** La cadena de filtros (stateless, sin CSRF, reglas de rutas, `denyAll` para el resto), los beans `PasswordEncoder`, `JwtEncoder` y `JwtDecoder`, y el 401 como `ProblemDetail`. 🧪 `SeguridadIntegrationTest`: `/actuator/health` responde sin token y `/api/admin/**` sin token da 401.
- [x] **T06: Admin inicial.** `AdminInicialRunner`. 🧪 Crea la admin si no hay ninguna, no la duplica y guarda la contraseña hasheada (nunca en texto plano).
- [x] **T07: `AuthService` (login).** DTOs `LoginRequest`/`LoginResponse`, `CredencialesInvalidasException` y la firma del JWT de 8 h. 🧪 `AuthServiceTest` con Mockito.
- [x] **T08: `AuthController` + `GlobalExceptionHandler`.** `POST /api/auth/login`, 401 con el mensaje genérico y 400 de validación. 🧪 `AuthControllerIntegrationTest`.
- [x] **T09: `GET /api/admin/me`.** `AdminController` + `AdminResponse`. 🧪 Con token válido da 200. Con token inválido o vencido da 401 (completa `SeguridadIntegrationTest`).

## Frontend

- [x] **T10: Proxy y HttpClient.** `proxy.conf.json` + `angular.json` + `provideHttpClient(withInterceptors([...]))`. Comprobar que `npm start` llega al backend.
- [x] **T11: `AuthService` (frontend).** Token en un signal + `localStorage`, `login()`, `logout()` y `estaLogueada` (revisa `exp`). 🧪
- [x] **T12: `authInterceptor`.** Agrega el header Bearer en `/api/admin`. Ante un 401 hace logout y redirige con `?expirada=1`. 🧪
- [x] **T13: `authGuard` + rutas.** `CanActivateFn` y rutas lazy `admin/login` y `admin`. 🧪
- [x] **T14: Pantalla de login.** Formulario reactivo mobile-first, errores por campo, mensaje genérico, "Tu sesión expiró" y `noindex`. 🧪 📱
- [x] **T15: Panel mínimo.** "Hola, {email}" desde `/api/admin/me` y el botón "Cerrar sesión". 🧪 📱

## Cierre

- [x] **T16: Prueba manual completa (DoD).** En 360 px y en un celular real: login, recarga, logout, `/admin` sin sesión y token alterado. Se anota el resultado acá.
  - **Resultado (2026-12-11):** el usuario recorrió la lista de verificación (validación, contraseña incorrecta, login, recarga, cerrar sesión, `/admin` sin sesión, token alterado, 360 px) y **funcionó todo bien**.
  - **2026-12-14:** el usuario decidió que alcanza con el modo celular del navegador y no se prueba en un celular real (ver `MEMORY.md`). La T16 queda cerrada.
- [x] **T17: Revisión y documentación.** `/code-review` y resolver los hallazgos. Revisar que `MEMORY.md`, el roadmap y los `CLAUDE.md` de backend y frontend estén al día. PR a `develop` con el CI en verde.
  - **Code review (nivel high, 2026-12-11):** 4 hallazgos, todos confirmados y resueltos, cada uno con su commit y su test:
    1. *Importante:* con `dev` como profile por defecto, un deploy sin profile arrancaba con la clave JWT pública → se quitó el default; `dev` solo en `spring-boot:run` y en los tests.
    2. *Importante:* el login quedaba trabado en "Ingresando…" si el guard rebotaba la navegación → se libera el botón y el aviso escucha la URL.
    3. *Importante:* `/admin/<algo>` daba una página en blanco → `admin` es una ruta padre con guard y un comodín (CA-7).
    4. *Menor:* el header `WWW-Authenticate` revelaba por qué falló el token → ahora es solo `Bearer`.
  - Documentación revisada: `MEMORY.md`, roadmap, `plan.md` y los `CLAUDE.md` (raíz y backend).
  - PR #4 mergeado a `develop` con el CI en verde.
  - **Explicación (2026-12-14):** el usuario leyó el recorrido tarea por tarea (`docs/learning/12-feature-001-recorrido-backend.md` y `13-feature-001-recorrido-frontend.md`, locales) y entiende los conceptos.

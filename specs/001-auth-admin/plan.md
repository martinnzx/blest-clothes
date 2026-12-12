# Plan 001: Autenticación del administrador

**Estado:** ✅ aprobado (2026-12-11) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/001-auth-admin`

## Resumen en criollo
La dueña entra a `/admin/login` con su email y su contraseña. El backend revisa la contraseña con BCrypt y, si está bien, le da una **pulsera** (un JWT) que vale por 8 horas. El frontend la guarda y la muestra en cada pedido al panel. Sin pulsera válida, el backend responde 401 y el frontend la manda al login. El catálogo público no pide nada.

```
Celular de la dueña                       Backend (Spring)
─────────────────────                     ──────────────────────────────
/admin/login ── email + contraseña ──▶ POST /api/auth/login
                                          BCrypt compara → firma un JWT (8 h)
           ◀── { token, expiraEn } ───────
guarda el token en localStorage
/admin/... ── Authorization: Bearer … ─▶ GET /api/admin/**
                                          el filtro revisa la firma y el vencimiento
           ◀── 200 con datos, o 401 ──────
```

## Decisiones (2026-12-11)
| Tema | Decisión | Por qué |
|---|---|---|
| Dónde guarda el token el frontend | `localStorage` | Sobrevive a recargar y a cerrar la pestaña, algo habitual en el celular (CA-4). El vencimiento de 8 h lo pone el token, no el lugar donde se guarda. Angular escapa el HTML por defecto, y eso reduce el riesgo de XSS. |
| Con qué se fabrica y se revisa el JWT | `spring-boot-starter-security-oauth2-resource-server` (el oficial de Spring) | Trae hecho el filtro que revisa la firma y el vencimiento, así que hay menos código de seguridad escrito a mano. No suma librerías de terceros: usa Nimbus por dentro. |
| Firma del token | HS256, con una clave secreta en `JWT_SECRET` (32 bytes o más) | Una sola app firma y verifica, así que no hace falta un par de claves pública y privada. |
| Cómo se crea la cuenta de la dueña | Al arrancar, a partir de `ADMIN_EMAIL` y `ADMIN_PASSWORD`, solo si todavía no hay ninguna admin | Ni la contraseña ni su hash quedan en el repo (que es público), y funciona igual en cualquier entorno. |
| Cerrar sesión | El frontend borra el token. No hay una lista negra en el servidor | Es lo que pide la spec (CA-6). El riesgo de un token copiado queda acotado a las 8 h. |
| Límite de intentos de login | Va al backlog, antes del deploy | BCrypt ya hace lento cada intento y la spec no lo pide. |
| Pantalla de login | No se enlaza desde el catálogo y lleva `<meta name="robots" content="noindex">` | Esconderla no es seguridad. La protección real es la contraseña más el backend. |
| CORS en desarrollo | Proxy de Angular (`/api` → `localhost:8080`) | El navegador ve un solo origen y no hace falta CORS en dev. El de producción se ve en la Fase 6. |

## Backend

### Dependencias nuevas (`backend/pom.xml`)
- `spring-boot-starter-security-oauth2-resource-server`, que ya incluye `spring-boot-starter-security`.
- `spring-boot-starter-security-test` (scope `test`), para armar pedidos "logueados" en los tests.

### Base de datos
`db/migration/V1__crear_tabla_usuario_admin.sql`
```sql
CREATE TABLE usuario_admin (
    id            BIGSERIAL    PRIMARY KEY,
    email         VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    creado_en     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

### Piezas (`com.blest.auth`)
| Pieza | Qué hace |
|---|---|
| `domain/UsuarioAdmin` | La entidad JPA de la tabla `usuario_admin`. |
| `repository/UsuarioAdminRepository` | `findByEmail(String)` (búsqueda sin distinguir mayúsculas: el email se guarda en minúsculas). |
| `dto/LoginRequest` | `record` con `@NotBlank @Email email` y `@NotBlank password`. |
| `dto/LoginResponse` | `record` con `token` y `expiraEn` (un `Instant`). |
| `dto/AdminResponse` | `record` con `email`, para `/me`. |
| `service/AuthService` | `login(LoginRequest)`. Busca por email y compara con `PasswordEncoder.matches`. Si coincide, firma el JWT con `JwtEncoder` (`sub` = email, `iat`, `exp` = ahora + 8 h). Si no, lanza `CredencialesInvalidasException`, la misma excepción para un email inexistente y para una contraseña incorrecta (CA-2). |
| `controller/AuthController` | `POST /api/auth/login` → 200 con `LoginResponse`. |
| `controller/AdminController` | `GET /api/admin/me` → 200 con el email de quien tiene la pulsera. Es el endpoint protegido más chico posible y le sirve al CA-8 y al frontend. |
| `config/SecurityConfig` | Ver abajo. |
| `config/JwtProperties` | `@ConfigurationProperties("blest.jwt")`: `secret` y `expiracion` (8h). |
| `AdminInicialRunner` | `ApplicationRunner`. Si `count() == 0` y están `blest.admin.email` y `blest.admin.password`, crea la admin con la contraseña hasheada y deja un log (sin la contraseña). Si faltan las variables, deja un `WARN` claro. Si ya existe la admin, no hace nada. |

### `SecurityConfig`
- `SecurityFilterChain`:
  - `csrf` desactivado: el token viaja en un header, no en una cookie, así que no hay CSRF posible.
  - sesión `STATELESS`.
  - `authorizeHttpRequests`:
    - `POST /api/auth/login`, `/api/public/**` y `/actuator/health` → `permitAll`;
    - `/api/admin/**` → `authenticated`;
    - cualquier otra ruta → `denyAll`.
  - `oauth2ResourceServer(jwt)`, con un `authenticationEntryPoint` que responde 401 como `ProblemDetail`.
- Beans:
  - `PasswordEncoder` (`BCryptPasswordEncoder`);
  - `JwtEncoder` (`NimbusJwtEncoder` con la clave secreta);
  - `JwtDecoder` (`NimbusJwtDecoder.withSecretKey(...)`, HS256).

### Errores (`com.blest.shared.GlobalExceptionHandler`)
- `CredencialesInvalidasException` → 401, `ProblemDetail` con `detail: "Email o contraseña incorrectos"`.
- `MethodArgumentNotValidException` → 400, `ProblemDetail` con los campos que fallaron.

### Configuración
- `application.yml`:
  ```yaml
  blest:
    jwt:
      secret: ${JWT_SECRET}
      expiracion: 8h
    admin:
      email: ${ADMIN_EMAIL:}
      password: ${ADMIN_PASSWORD:}
  ```
- `application-dev.yml`: un `JWT_SECRET` de desarrollo por defecto (marcado como "solo dev") y una admin de prueba (`admin@blest.local`).
- `.env.example`: se suman `JWT_SECRET`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`, con un comentario.
- Tests: los valores se cargan en las propiedades de test, así que el CI no necesita secretos.

## Frontend

| Pieza | Qué hace |
|---|---|
| `proxy.conf.json` + `angular.json` | `npm start` manda `/api` a `localhost:8080`. |
| `app.config.ts` | `provideHttpClient(withInterceptors([authInterceptor]))`. |
| `core/auth/auth.ts` (clase `Auth`) | Guarda el token en un `signal`, que arranca leyendo `localStorage` con la clave `blest_token`. Tiene: `login(email, password)` (llama a la API y guarda el token); `logout()` (borra el token y navega a `/admin/login`); `estaLogueada()`, un método que da `true` si hay un token y su `exp` todavía no pasó. Es un método y no un `computed` porque depende de la hora actual, que no es un signal. |
| `core/auth/auth-interceptor.ts` | Agrega `Authorization: Bearer <token>` a los pedidos a `/api/admin/**`. Si la respuesta es un 401 (y no es el login), hace `logout()` y navega a `/admin/login?expirada=1` (CA-5). |
| `core/auth/auth-guard.ts` | `CanActivateFn`: si `estaLogueada()`, deja pasar. Si no, devuelve un `UrlTree` a `/admin/login` (CA-7). Si había un token pero venció, agrega `?expirada=1` (CA-5). |
| `features/admin/login/` (`login.ts` + `login.html`) | Componente con un formulario reactivo. Usa `type="email"`, `autocomplete="username"` / `"current-password"`, inputs de 16 px y un botón de ancho completo de 44 px o más (constitution §7). Muestra el error de cada campo (CA-3), el mensaje "Email o contraseña incorrectos" (CA-2) y "Tu sesión expiró" si llega con `?expirada=1`. Lleva `noindex`. Si ya está logueada, va directo al panel. |
| `features/admin/panel/` (`panel.ts` + `panel.html`) | Pantalla mínima con "Hola, {email}" (sale de `/api/admin/me`) y el botón "Cerrar sesión" (CA-6). La feature 002 la reemplaza por la gestión real. |
| `app.routes.ts` | Rutas lazy: `admin/login` (pública) y `admin` como ruta padre con `canActivate` y `canActivateChild: [authGuard]`. Sus hijas: `""` (el panel) y `**` (cualquier otra `/admin/...` vuelve al panel, pasando por el guard: CA-7). |

## Tests
**Backend**
- `AuthServiceTest` (Mockito):
  - credenciales correctas → token;
  - email inexistente → `CredencialesInvalidasException`;
  - contraseña incorrecta → la misma excepción.
- `AuthControllerIntegrationTest` (MockMvc + Testcontainers):
  - login correcto → 200 y token;
  - contraseña incorrecta y email inexistente → 401 con el mismo `detail`;
  - email mal formado o vacío → 400.
- `SeguridadIntegrationTest`:
  - `/api/admin/me` sin token, con token inválido o con token vencido → 401;
  - `/api/admin/me` con token válido → 200;
  - `/actuator/health` sin token → 200.
- `AdminInicialRunnerTest`: crea la admin si no hay ninguna y no la duplica en un segundo arranque.

**Frontend**
- `auth.service`: login guarda el token, logout lo borra, y un token vencido da `estaLogueada = false`.
- `auth.interceptor`: agrega el header en `/api/admin` y no en otros pedidos. Ante un 401 hace logout y redirige.
- `auth.guard`: deja pasar con sesión y redirige sin sesión.
- Componente de login: el formulario inválido no se envía y un 401 muestra el mensaje genérico.

**Manual (DoD)**, en 360 px y en un celular real:
- login;
- recargar (sigue logueada);
- cerrar sesión;
- entrar a `/admin` sin sesión (va al login);
- borrar o alterar el token a mano (va al login con "Tu sesión expiró").

## Criterios de aceptación → dónde se cumplen y cómo se prueban
| CA | Pieza | Test |
|---|---|---|
| CA-1 login correcto | `AuthService`, `AuthController`, componente de login | `AuthControllerIntegrationTest`, manual |
| CA-2 mensaje genérico | `CredencialesInvalidasException` + handler | `AuthServiceTest`, `AuthControllerIntegrationTest`, test del componente |
| CA-3 validación | Validadores del formulario + `@Valid` | test del componente, `AuthControllerIntegrationTest` (400) |
| CA-4 sigue logueada al recargar | `localStorage` + signal | test de `auth.service`, manual |
| CA-5 vence a las 8 h | `exp` del JWT + interceptor | `SeguridadIntegrationTest` (token vencido), test del interceptor |
| CA-6 cerrar sesión | `logout()` | test de `auth.service`, manual |
| CA-7 `/admin` sin login | `authGuard` | test del guard |
| CA-8 API sin credenciales → 401 | `SecurityConfig` | `SeguridadIntegrationTest` |
| CA-9 catálogo público | `permitAll` en `/api/public/**`, rutas públicas sin guard | `SeguridadIntegrationTest` (ruta pública), manual |

## Fuera de este plan
- El límite de intentos de login (backlog).
- El CORS de producción, el hosting y el manejo real de los secretos (Fase 6).
- Recuperar la contraseña (fuera de alcance según la spec).

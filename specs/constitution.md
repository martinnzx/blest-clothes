# Constitution: Blest Clothes

Principios y convenciones que valen para **todas** las features. Si algo de acá tiene que cambiar, se cambia de forma explícita y se registra en `MEMORY.md`.

## 1. Principios
1. **Simple primero.** Se resuelve el problema real del negocio con la menor complejidad posible. Nada se construye "por si acaso".
2. **Spec antes que código.** Toda feature pasa por `spec.md` → `plan.md` → `tasks.md` antes de implementarse.
3. **Entender antes que aceptar.** No entra código que el autor no pueda explicar.
4. **Mobile-first.** Las clientas llegan desde Instagram o WhatsApp en el celular.
5. **El stock nunca miente.** El stock no puede quedar negativo, y toda operación que lo modifica es transaccional.
6. **Probado o no terminado.** Cada criterio de aceptación tiene al menos un test o una verificación manual documentada.

## 2. Stack
| Capa | Tecnología |
|------|------------|
| Backend | Java 21 LTS, Spring Boot 4.x, Spring Web, Spring Data JPA, Spring Security (JWT), Bean Validation, Flyway, springdoc-openapi |
| Base de datos | PostgreSQL (con Docker en desarrollo) |
| Frontend | Angular (última versión estable): componentes standalone, signals, rutas lazy, Tailwind CSS |
| Tests | JUnit 5, Mockito, MockMvc, Testcontainers · el runner por defecto de Angular |
| CI | GitHub Actions |

## 3. Convenciones de código

### Idioma
- El **dominio va en español**: entidades, tablas, columnas, DTOs y métodos de negocio (`Producto`, `Variante`, `registrarVenta()`).
- Los **sufijos y conceptos técnicos quedan en inglés**: `ProductoController`, `ProductoService`, `VarianteRepository`, `ProductoResponse`.
- Los identificadores no llevan tildes ni ñ.
- Tablas y columnas en `snake_case` y singular (`producto`, `detalle_venta`, `creado_en`).

### Backend
- Paquetes por feature: `com.blest.<feature>` (`auth`, `catalogo`, `ventas`, `dashboard`, `shared`). Adentro van `controller`, `service`, `repository`, `dto` y `domain`.
- Los DTOs son `record`. Las entidades JPA nunca se exponen directamente en la API.
- La validación se hace con Bean Validation (`@NotBlank`, `@Positive`, ...) en los DTOs de entrada.
- Los errores se manejan centralizados en `GlobalExceptionHandler` y se responden con `ProblemDetail` (RFC 9457).
- El esquema de la base se maneja solo con migraciones Flyway (`V<n>__descripcion.sql`); `ddl-auto` queda en `validate`.
- La inyección de dependencias es por constructor.
- Rutas de la API: `/api/public/**` (sin auth), `/api/auth/**` y `/api/admin/**` (requiere JWT).

### Frontend
- Estructura: `core/` (auth, interceptores, guards), `features/<feature>/` y `shared/ui/`.
- El estado local se maneja con signals. Los servicios HTTP viven por feature.
- Las rutas de `/admin/**` se protegen con un guard funcional.
- Se escribe en Tailwind, empezando por las pantallas chicas.

### Git (flujo de ramas)
```
main ──────────────●──────────────●────────   producción: solo recibe merges desde develop
                  /              /
develop ──●──●───●────●────●────●──────────   desarrollo: integra las features terminadas
          \    /       \      /
feature/001-auth-admin  feature/002-gestion-catalogo
```
- **`main`** es producción. Nunca se commitea directo: solo recibe merges desde `develop` cuando hay una versión lista para publicar, y cada uno se etiqueta (`v0.1.0`, ...).
- **`develop`** es el entorno de desarrollo y la rama base de todo el trabajo diario.
- **Ramas de trabajo:** cada feature sale de `develop` como `feature/<nnn-nombre>` (ej. `feature/001-auth-admin`), y los arreglos como `fix/<descripcion>`. Vuelven a `develop` por PR, con el CI en verde.
- **Hotfix urgente en producción:** sale de `main` como `hotfix/<descripcion>` y se mergea en `main` y en `develop`.
- Los commits siguen **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).

## 4. Testing
- **Services:** tests unitarios con Mockito para la lógica de negocio.
- **Controllers y repositorios:** tests de integración con MockMvc y Testcontainers, contra un Postgres real.
- **Frontend:** tests de servicios, guards y componentes con lógica.
- Los casos críticos son obligatorios: descuento de stock, stock insuficiente, anulación de venta y acceso sin token.

## 5. Seguridad
- Las contraseñas se guardan con hash BCrypt.
- El JWT se firma con una clave que llega por variable de entorno y tiene vencimiento.
- Los secretos nunca van al repo: `.env` está en `.gitignore` y se versiona un `.env.example`.
- En producción, CORS se restringe al dominio del frontend.

## 6. Definición de terminado (DoD)
Una feature está terminada cuando:
- [ ] Todos los criterios de aceptación de su `spec.md` se cumplen.
- [ ] Todas las tareas de `tasks.md` están tildadas.
- [ ] Los tests pasan localmente y en el CI.
- [ ] Se revisó con `/code-review` y se resolvieron los hallazgos.
- [ ] Las decisiones nuevas están en `MEMORY.md` y el roadmap está actualizado.

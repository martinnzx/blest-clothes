# Constitution: Blest Clothes

Principios y convenciones que valen para **todas** las features. Si algo de acá tiene que cambiar, se cambia de forma explícita y se registra en `MEMORY.md`.

## 1. Principios
1. **Simple primero.** Se resuelve el problema real del negocio con la menor complejidad posible. Nada se construye "por si acaso".
2. **Spec antes que código.** Toda feature pasa por `spec.md` → `plan.md` → `tasks.md` antes de implementarse.
3. **Entender antes que aceptar.** No entra código que el autor no pueda explicar.
4. **Mobile-first, en TODA la app.** Las clientas (que llegan desde Instagram o WhatsApp) y también la dueña, que gestiona el stock, usan principalmente el **celular**. Cada pantalla, incluido el panel admin, se diseña y prueba primero para el celular; la versión de escritorio es una mejora progresiva. Ver la sección 7.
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
| Agentes de IA | Claude Code (planifica y revisa) y Antigravity (implementa), en Orca. El contexto común está en `AGENTS.md`, con los roles en su sección "Roles" |

## 3. Convenciones de código

### Idioma
- El **dominio va en español**: entidades, tablas, columnas, DTOs y métodos de negocio (`Prenda`, `Variante`, `registrarVenta()`).
- Los **sufijos y conceptos técnicos quedan en inglés**: `PrendaController`, `PrendaService`, `VarianteRepository`, `PrendaResponse`.
- Los identificadores no llevan tildes ni ñ.
- Tablas y columnas en `snake_case` y singular (`prenda`, `detalle_venta`, `creado_en`).

### Backend
- Paquetes por feature: `com.blest.<feature>` (`auth`, `catalogo`, `ventas`, `dashboard`, `shared`). Adentro van `controller`, `service`, `repository`, `dto` y `domain`.
- Los DTOs son `record`. Las entidades JPA nunca se exponen directamente en la API.
- La validación se hace con Bean Validation (`@NotBlank`, `@Positive`, ...) en los DTOs de entrada.
- Los errores se manejan centralizados en `GlobalExceptionHandler` y se responden con `ProblemDetail` (RFC 9457).
- El esquema de la base se maneja solo con migraciones Flyway (`V<n>__descripcion.sql`); `ddl-auto` queda en `validate`.
- La inyección de dependencias es por constructor.
- Rutas de la API: `/api/public/**` y `POST /api/auth/login` sin auth; `/api/admin/**` requiere JWT; cualquier otra ruta se rechaza.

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
- [ ] Cada pantalla se probó en 360 px con el modo celular del navegador (DevTools) y cumple las reglas de la sección 7.
- [ ] Todas las tareas de `tasks.md` están tildadas.
- [ ] Los tests pasan localmente y en el CI.
- [ ] Claude Code la revisó completa con `/code-review` y se resolvieron los hallazgos.
- [ ] **Toda la documentación y la memoria están al día** (ver "Documentación siempre al día", abajo).

### Documentación siempre al día (obligatorio)
La documentación es el contexto del proyecto: si queda vieja, la próxima sesión arranca con información falsa. Por eso:
- **Al terminar una tarea, una feature o cualquier hito** (una prueba manual, un code review, abrir o mergear un PR, cerrar una sesión), se revisa y actualiza **antes** del commit o del PR:
  - `specs/<nnn-nombre>/tasks.md`: tareas tildadas y su resultado (pruebas, hallazgos, PR);
  - `specs/roadmap.md`: la sección "▶️ Próxima sesión" (dónde quedamos, qué sigue, tests, estado de la rama y del PR), la tabla del MVP y los pendientes chicos;
  - `MEMORY.md`: cada decisión nueva, con su motivo;
  - esta constitution y los `AGENTS.md`, si cambió una regla, un comando o una convención;
  - la memoria de Claude Code, cuando el que cierra es Claude.
- **Las secciones de estado se reescriben, no se les agrega un párrafo:** "Dónde quedamos", "Lo primero de la próxima sesión" y la tabla del MVP tienen que describir el estado real, no el de cuando se escribieron.
- La documentación viaja **en la misma rama** que el cambio que describe.

### Formato de `tasks.md`
Las tareas las escribe Claude Code y las implementa Antigravity, que no ve el chat donde se planificó. Por eso cada tarea tiene que alcanzar por sí sola:
- **Archivos:** qué archivos crea o toca.
- **Qué hacer:** el cambio concreto, con referencia a la sección de `plan.md` y a los criterios de aceptación (CA-n, RN-n).
- **Cómo se prueba:** los tests que hay que escribir y el comando para correrlos (`./mvnw verify`, `npm test`), y la prueba a 360 px si la tarea lleva 📱.
- **Terminada cuando:** la condición concreta para tildarla.

Debajo de cada tarea, el implementador anota el resultado: tests, hallazgos y diferencias con el plan.

## 7. Reglas mobile-first
Aplican a **todas** las pantallas, públicas y del admin.

**Diseño**
- Se diseña primero para **360 px de ancho**. En Tailwind, las clases sin prefijo son para el celular, y `sm:`, `md:` y `lg:` solo agregan mejoras para pantallas más grandes.
- No hay scroll horizontal en ningún ancho a partir de 320 px.
- Una columna por defecto. Las grillas de varias columnas empiezan recién en `sm:` o `md:`. **Excepción:** la grilla de prendas del catálogo público va en 2 columnas desde el celular (`MEMORY.md`, 2026-12-18).

**Interacción táctil**
- Botones y elementos tocables de **44×44 px como mínimo**, con separación suficiente entre ellos.
- Las acciones principales quedan **al alcance del pulgar**: abajo, o con botones de ancho completo.
- No se depende del `hover`: todo lo que aparece al pasar el mouse también tiene que funcionar con un toque.
- Los formularios usan el teclado correcto (`type="email"`, `inputmode="numeric"` o `"decimal"` para precios y stock), `autocomplete`, y textos de 16 px como mínimo en los inputs (así iOS no hace zoom).

**Panel admin en el celular**
- No se usan tablas anchas: los listados se muestran como **tarjetas** en el celular y como tabla solo desde `md:`.
- Las tareas frecuentes (cargar una prenda, ajustar el stock, registrar una venta) tienen que poder hacerse cómodamente con una mano.
- La carga de fotos permite **sacar una foto con la cámara** del celular (`accept="image/*"`).

**Rendimiento (datos móviles)**
- Las imágenes se redimensionan y comprimen en el backend (JPEG con `ImageIO`; en el deploy, el proveedor en la nube entrega WebP o AVIF), se cargan con `loading="lazy"` y llevan `width` y `height` para que la página no salte.
- Las rutas son lazy, para que el bundle inicial sea chico.
- Objetivo: Lighthouse **mobile** ≥ 90 en Performance y Accessibility para el catálogo.

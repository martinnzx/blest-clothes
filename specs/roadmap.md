# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-17)
### Dónde quedamos
**La implementación de la 002 (gestión de catálogo) está en curso** en la rama `feature/002-gestion-catalogo`, subida a GitHub con el **PR #8 a `develop`** abierto (2026-12-17). El avance está tildado en `tasks.md`: están hechas la **T01** (migraciones V2 y V3), la **T02** (errores compartidos y `PaginaResponse`), la **T03** (categorías), la **T04** (talles), la **T05** (colores), la **T06** (entidades de la prenda), la **T07** (alta, detalle y edición de prendas), la **T08** (variantes), la **T09** (guardado y procesamiento de fotos), la **T10** (endpoints de fotos y URL pública), la **T11** (activar, desactivar y borrar), la **T12** (listado con filtros) y, en el frontend, de la **T13** a la **T19** (layout del panel, listas, listado, edición, variantes, fotos y activar/borrar). **El backend y el frontend de la 002 están completos** (195 tests de backend y 109 de frontend en verde). Las tareas de la T01 a la T20 están commiteadas, una por commit, más un commit con los 5 arreglos del `/code-review`.

La planificación está aprobada:
- `specs/002-gestion-catalogo/spec.md`: 10 historias y 32 CA. Modelo: `Categoria`, `Talle`, `Color`, `Prenda`, `Variante` y `FotoPrenda`.
- `plan.md`: las decisiones técnicas, las migraciones en SQL, los endpoints y las pantallas.
- `tasks.md`: 21 tareas (T01 a T12 backend, T13 a T19 frontend, T20 y T21 cierre).
- Las decisiones están en `MEMORY.md` (2026-12-14). Las más importantes:
  - la entidad se llama `Prenda`;
  - las fotos se guardan en JPEG y la interfaz se llama `FotoStorage`;
  - el borrado es físico y solo para prendas inactivas;
  - cada cambio de una variante se guarda en el momento.

### ⭐ Lo primero de la próxima sesión
**Cerrar la T21: mergear el PR #8** (https://github.com/martinnzx/blest-clothes/pull/8) cuando el CI esté en verde. El merge lo hace el usuario en GitHub. Ya está hecho el resto de la T21: el `/code-review` (5 hallazgos, todos resueltos, ver `tasks.md`), la documentación al día y el PR abierto. Después del merge: tildar la T21, marcar la 002 como ✅ en la tabla del MVP, y arrancar la identidad visual. Para cada tarea nueva, seguir el ciclo de `tasks.md`:
1. Preguntarle al usuario qué conceptos nuevos de la tarea no conoce, y explicarlos en el chat cuando él da el sí.
2. Implementar, que el usuario revise, correr `./mvnw verify` (con Docker abierto) y tildar.
3. Una tarea por vez, y commit solo cuando el usuario lo pida.

Para repasar antes, si hace falta: apuntes 10 (Flyway) y 14 (relaciones JPA).

### Después
- Cuando se quiera publicar: PR de `develop` a `main`.
- **Identidad visual** (antes de la 003): elegimos nosotros la paleta, la tipografía y el logo provisorio.

### A tener en cuenta en la spec y el plan de la 002
Salió de los apuntes 14 a 20 y está verificado en el código y en los docs:
- **Variantes y ventas:** cuando las ventas (005) apunten a las variantes, borrar una variante va a chocar con la clave foránea. En la 002 la variante se borra del todo; la 005 revisa si conviene desactivarla en vez de borrarla.
- **Paginación:**
  - bajar `max-page-size` (por defecto es 2000);
  - aceptar `sort` solo con una lista blanca de campos;
  - no devolver `Page` crudo: usar `PagedModel`, `via-dto` o un record propio.
- **Fotos:**
  - ~~WebP o JPEG~~ → **resuelto:** JPEG con `ImageIO`, y WebP o AVIF desde la nube en el deploy (ver `MEMORY.md`).
  - ~~Nombre de la interfaz~~ → **resuelto:** `FotoStorage`.
  - El tope de subida de Spring es 1 MB por archivo, menos que una foto de celular: configurarlo.
  - La barra de progreso necesita `withXhr()`, porque Angular usa `fetch` por defecto.
- **Formularios:** Signal Forms ya es estable en Angular 22. La recomendación es seguir con formularios reactivos, como el login.
- **Errores:**
  - ~~`DataIntegrityViolationException` no tiene handler y termina en 500: mapearla a 409.~~ → **resuelto en la T02:** 409 genérico, sin el mensaje de la base.
  - El login no lee `errores` del 400: si el backend rechaza la validación, muestra un mensaje genérico. Hoy no pasa porque el frontend valida antes.
  - El `toString` de `LoginRequest` (un record) incluye la contraseña. No se loguea, pero conviene taparla.

### Pendientes chicos
- [x] Panel admin: mover la llamada a `/api/admin/me` a un servicio de la feature y manejar el error. Hecho en la T13 (`AdminApi` y el error con "Reintentar", CA-32).
- [x] GitHub: borrar a mano las ramas remotas mergeadas antes de activar el borrado automático (`feature/000-setup`, `docs/cierre-fase-0`, `feature/001-auth-admin`). El borrado automático ya está activo (2026-12-14), pero solo actúa en los merges nuevos. Borradas el 2026-12-14.
- [ ] `backend/CLAUDE.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta.
- [ ] `frontend/CLAUDE.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.
- [ ] Prettier está en el proyecto (`.prettierrc`) pero nadie lo corre: `npx prettier --check "src/**/*.{ts,html}"` marca archivos viejos (`login.html`, `main.ts`, `index.html`). Los archivos de la 002 sí están formateados. Decidir si se suma al CI o un script `npm run format`.
- Apuntes pendientes, para cuando se usen: signals en detalle, `@if`/`@for` y rutas lazy con guards.

### Para arrancar el entorno
- Abrir Docker Desktop y correr `docker compose up -d` (Postgres en el puerto 5433).
- Backend: `cd backend && ./mvnw spring-boot:run`. Admin de desarrollo: `admin@blest.local` / `admin-dev-123`.
- Frontend: `cd frontend && npm start` → http://localhost:4200/admin/login.

## Fase 0: Fundaciones ✅
| Tarea | Estado |
|-------|--------|
| Documentos base (`CLAUDE.md`, `MEMORY.md`, constitution, roadmap) | ✅ |
| Instalar Docker Desktop (WSL2) | ✅ |
| `git init` + `.gitignore` + ramas `main`/`develop` + repo en GitHub | ✅ |
| Proyecto Spring Boot vacío que compila (`backend/`) | ✅ |
| Proyecto Angular vacío que compila (`frontend/`) | ✅ |
| `docker-compose.yml` con PostgreSQL | ✅ |
| CI básico en GitHub Actions | ✅ |
| PR #1 `feature/000-setup` → `develop` | ✅ |

## MVP
| # | Feature | Carpeta | Estado |
|---|---------|---------|--------|
| 001 | Auth admin | `specs/001-auth-admin/` | ✅ |
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | 🔨 (PR #8 abierto) |
| — | **Identidad visual** (antes de la 003): paleta de Blest (la elegimos nosotros; la dueña pide ajustes después), tipografía y logo en el `@theme` de `styles.css`, y componentes base en `shared/ui/` (botón, input, tarjeta) | — | ⬜ |
| 003 | Catálogo público con filtros | `specs/003-catalogo-publico/` | ⬜ |
| 004 | Botón WhatsApp con mensaje prearmado | `specs/004-whatsapp/` | ⬜ |
| 005 | Registro de ventas | `specs/005-ventas/` | ⬜ |
| 006 | Dashboard y alertas de stock bajo | `specs/006-dashboard/` | ⬜ |

**Hito:** al terminar la 003 y la 004, la app ya se puede usar con clientas reales.

## Fase 6: Deploy
- Elegir el hosting (gratuito o VPS) y anotarlo en `MEMORY.md`.
- Pasar las imágenes a almacenamiento en la nube.
- Dominio y HTTPS.
- README de portfolio con capturas y demo.

## Backlog (después del MVP)
- Archivar prendas en vez de borrarlas (soft delete)
- Etiquetas "Nuevo ingreso" y "Oferta", precio promocional
- Exportar el stock y las ventas a CSV
- Preview linda al compartir el link de una prenda (Open Graph)
- PWA (instalar la app en el celular)
- Varios usuarios admin
- Precio de costo de cada prenda (para calcular la ganancia en el dashboard)
- Límite de intentos de login (bloqueo temporal tras varios fallos). **Hacerlo antes del deploy (Fase 6).**

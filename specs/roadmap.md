# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-14)
### Dónde quedamos
La **feature 001 (login de la admin) está terminada y mergeada** en `develop` (PR #4, CI en verde).

El 2026-12-14 se cerró la 001:
- **Explicación de la 001:** el profesor escribió el recorrido tarea por tarea (`docs/learning/12-…` y `13-…`, locales). El usuario lo leyó y entiende los conceptos.
- **Prueba en el celular:** alcanza con el modo celular del navegador; no se prueba en un celular real. Se corrigió el DoD de la constitution.
- **Identidad visual:** la paleta y el estilo los decidimos nosotros, sin esperar a la dueña. Ella pide ajustes después, si hacen falta.
- **Apuntes numerados:** `docs/learning/NN-tema.md` en orden de aprendizaje, con el índice en `docs/learning/README.md`.
- **Conceptos de la 002:** quedaron explicados de antemano, en los apuntes 14 a 20 (relaciones JPA, DTOs, paginación, subida multipart, almacenamiento de fotos, CRUD en Angular y validación en dos capas).

### Lo que sigue, en este orden
1. Mergear la rama `docs/cierre-001` a `develop` y abrir el **PR `develop` → `main`**: es la primera versión con login.
2. **Feature 002 (gestión de catálogo):** spec → plan → tasks. Sin código hasta que spec y plan estén aprobados. Los conceptos ya están explicados; en el chat se repasa lo que haga falta.
3. **Identidad visual** (antes de la 003): elegimos la paleta, la tipografía y el logo provisorio nosotros.

### A tener en cuenta en la spec y el plan de la 002
Salió de los apuntes 14 a 20 y está verificado en el código y en los docs:
- **Variantes y ventas:** cuando las ventas (005) apunten a las variantes, borrar una variante va a chocar con la clave foránea. Hay que pensar si conviene desactivarla en vez de borrarla.
- **Paginación:**
  - bajar `max-page-size` (por defecto es 2000);
  - aceptar `sort` solo con una lista blanca de campos;
  - no devolver `Page` crudo: usar `PagedModel`, `via-dto` o un record propio.
- **Fotos:**
  - Java no escribe WebP sin una librería extra, y la constitution §7 lo pide. Decidir entre sumar la librería (y justificarla en `MEMORY.md`) o usar JPEG comprimido.
  - `MEMORY.md` llama `ImageStorageService` a la interfaz, en inglés, contra la convención de dominio en español (el apunte usa `AlmacenamientoFotos`). Decidir el nombre.
  - El tope de subida de Spring es 1 MB por archivo, menos que una foto de celular: configurarlo.
  - La barra de progreso necesita `withXhr()`, porque Angular usa `fetch` por defecto.
- **Formularios:** Signal Forms ya es estable en Angular 22. La recomendación es seguir con formularios reactivos, como el login.
- **Errores:**
  - `DataIntegrityViolationException` no tiene handler y termina en 500: mapearla a 409.
  - El login no lee `errores` del 400: si el backend rechaza la validación, muestra un mensaje genérico. Hoy no pasa porque el frontend valida antes.
  - El `toString` de `LoginRequest` (un record) incluye la contraseña. No se loguea, pero conviene taparla.

### Pendientes chicos
- [ ] Panel admin: mover la llamada a `/api/admin/me` a un servicio de la feature y manejar el error (hacerlo en la 002).
- [x] GitHub: borrar a mano las ramas remotas mergeadas antes de activar el borrado automático (`feature/000-setup`, `docs/cierre-fase-0`, `feature/001-auth-admin`). El borrado automático ya está activo (2026-12-14), pero solo actúa en los merges nuevos. Borradas el 2026-12-14.
- [ ] `backend/CLAUDE.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta.
- [ ] `frontend/CLAUDE.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.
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
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | ⬜ |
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
- Límite de intentos de login (bloqueo temporal tras varios fallos). **Hacerlo antes del deploy (Fase 6).**

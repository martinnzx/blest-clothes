# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-21)
### Dónde quedamos
Ya están en `develop`, con el CI en verde:
- **Fase 0 y 001, auth admin** (PR #1 y #4).
- **002, gestión de catálogo** (PR #8 y #9). Desde el celular, la dueña carga categorías, talles, colores y prendas con precio, variantes (talle, color y stock) y hasta 8 fotos.
- **Identidad visual "Bordó satinado"** (PR #10 y #11):
  - bordó `#6B1530`, Bodoni Moda y Jost, con tokens por función en el `@theme`;
  - los componentes base de `shared/ui/` (`appBoton`, `appEntrada`, `app-campo`, `appChip` y `app-logo`).
- **003, catálogo público con filtros** (PR #12, mergeado el 2026-12-18):
  - la grilla en `/`: filtros, búsqueda y orden en la URL, y "Ver más";
  - el detalle en `/prendas/:id`: fotos deslizables, talles y colores tachados, y el aviso de "Última unidad" o "Últimas unidades";
  - el backend en `/api/public/prendas`, `/prendas/{id}` y `/filtros`, sin el número de stock.

  El detalle está en `specs/003-catalogo-publico/`, y las decisiones en `MEMORY.md` (2026-12-18).

**Flujo nuevo con dos agentes (2026-12-21):**
- Claude Code planifica (spec, plan y tasks) y revisa (code review y cierre de la documentación).
- Antigravity implementa las tareas, de a una, y explica los conceptos nuevos antes de cada una.
- El contexto común pasó a `AGENTS.md` (raíz, `backend/` y `frontend/`), y los `CLAUDE.md` solo lo importan.
- Se trabaja en Orca, en el workspace principal, y las ramas se cambian con git.

El detalle está en `AGENTS.md` ("Roles") y en `MEMORY.md` (2026-12-21).

Además:
- **Tests:** 218 de backend y 165 de frontend, en verde.
- **Git:** no queda ninguna feature en curso. El flujo nuevo va en la rama `docs/flujo-agents-md`, con el PR #14 a `develop` abierto (2026-12-21). Falta que el CI dé verde y que el usuario lo mergee. `develop` todavía no se pasó a `main`.
- **Base local:** hay 14 prendas de prueba cargadas por SQL (13 activas y 1 inactiva), útiles para probar la 004.

### ⭐ Lo primero de la próxima sesión: la 004 (botón de WhatsApp)
**Rama nueva desde `develop`:** `feature/004-whatsapp`, en el workspace principal de Orca (`git switch develop`, `git pull`, `git switch -c feature/004-whatsapp`), con una terminal de Claude Code y otra de Antigravity. Es la primera feature con el flujo nuevo: anotar en `MEMORY.md` qué funcionó y qué no.

**Claude Code** escribe primero `specs/004-whatsapp/spec.md`, después `plan.md` y `tasks.md`, cada uno aprobado por el usuario antes de pasar al siguiente. No se escribe código sin la spec y el plan aprobados. Las tareas siguen el formato de la constitution §6, para que Antigravity las tome sin el chat.

**Lo que ya existe y la 004 aprovecha:**
- **El lugar del botón:** en el detalle (`features/catalogo/detalle/detalle.html`) ya está el `<div data-lugar="whatsapp">` (CA-16 de la 003), y un test que lo busca.
- **Lo que el mensaje puede usar:**
  - en el detalle: el nombre, el precio (`formatearPrecio`, en `shared/precio.ts`) y la URL de la prenda;
  - el talle y el color elegidos (`talleId`, `colorId` y sus nombres);
  - el aviso de stock y si la prenda está sin stock.
- **El botón:** `appBoton` con la variante `principal`, que es un `<a>` de verdad, así que puede ser un link a `https://wa.me/<número>?text=...`.

**Preguntas que tiene que contestar la spec:**
- **El número de WhatsApp de Blest:** ¿dónde se configura? Puede ir fijo en el frontend (`environment`), en una variable de entorno que el backend expone, o editarse desde el panel. Hoy no existe en ningún lado.
- **El texto del mensaje prearmado:** ¿qué datos lleva? Por ejemplo: nombre, talle, color, precio y link. ¿Qué dice si la clienta no eligió talle o color?
- **Si la prenda está sin stock o la combinación elegida no tiene:** ¿el botón se muestra igual (para encargarla) o cambia de texto?
- **¿Hace falta un botón general de WhatsApp** en la grilla o en el layout, para consultas que no son de una prenda?
- **Probar el link en un celular de verdad:** `wa.me` abre la app en el celular y WhatsApp Web en la compu.

**Antigravity** implementa cada tarea con el ciclo de `AGENTS.md` ("Si sos el implementador"):
1. Le pregunta al usuario qué conceptos nuevos de la tarea no conoce, y los explica en el chat cuando él da el sí. Si dice "no expliques", implementa directo.
2. Implementa, corre los tests, tilda y anota el resultado en `tasks.md`, y el usuario revisa.
3. Una tarea por vez, y commit solo cuando el usuario lo pida.

Al terminar las tareas, **Claude Code** hace el `/code-review` de la feature y cierra toda la documentación (constitution §6) antes del PR.

### Después
- Al terminar la 004, **la app ya se puede usar con clientas reales**. Antes de publicar hay que ver el deploy (Fase 6) y el límite de intentos de login (backlog).
- Cuando se quiera publicar: PR de `develop` a `main`, con su etiqueta (`v0.1.0`).
- Siguen la 005 (registro de ventas) y la 006 (dashboard).
- Los pendientes chicos de abajo, por ejemplo Lighthouse con el build de producción y Prettier.

### Notas técnicas de la 002 (algunas siguen vigentes para la 005)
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
- [ ] `backend/AGENTS.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta.
- [ ] `frontend/AGENTS.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.
- [ ] Prettier está en el proyecto (`.prettierrc`) pero nadie lo corre: `npx prettier --check "src/**/*.{ts,html}"` marca archivos viejos (`login.html`, `main.ts`, `index.html`). Los archivos de la 002 sí están formateados. Decidir si se suma al CI o un script `npm run format`.
- [ ] **Identidad visual: terminar la prueba manual a 360 px** (la T09 quedó parcial). Revisar con DevTools a 360 px que ninguna pantalla del panel tenga scroll horizontal, que el foco se vea al recorrer con Tab, y que con "Slow 4G" el texto aparezca con la fuente de respaldo mientras cargan las fuentes. Postergada el 2026-12-18: se puede hacer junto con la prueba a 360 px de la 003.
- [ ] **Lighthouse de la 003 con el build de producción** (`npm run build` y servir `dist/`): con `npm start` dio Performance 60 (sin minificar). La meta es ≥ 90 (constitution §7).
- [ ] Reemplazar `public/favicon.ico` (es el de Angular; hoy es solo el respaldo del `favicon.svg`) cuando haya un logo definitivo.
- Apuntes pendientes, para cuando se usen: signals en detalle, `@if`/`@for` y rutas lazy con guards.

### Para arrancar el entorno
- Abrir Docker Desktop y correr `docker compose up -d` (Postgres en el puerto 5433).
- Backend: `cd backend && ./mvnw spring-boot:run`. Admin de desarrollo: `admin@blest.local` / `admin-dev-123`.
- Frontend: `cd frontend && npm start` → http://localhost:4200/admin/login.

## Fase 0: Fundaciones ✅
| Tarea | Estado |
|-------|--------|
| Documentos base (`AGENTS.md`, `CLAUDE.md`, `MEMORY.md`, constitution, roadmap) | ✅ |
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
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | ✅ (PR #8, 2026-12-18) |
| — | **Identidad visual** (antes de la 003): paleta de Blest (la elegimos nosotros; la dueña pide ajustes después), tipografía y logo en el `@theme` de `styles.css`, y componentes base en `shared/ui/` (botón, input, tarjeta) | `specs/identidad-visual/` | ✅ (PR #10, 2026-12-18) |
| 003 | Catálogo público con filtros | `specs/003-catalogo-publico/` | ✅ (PR #12, 2026-12-18) |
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

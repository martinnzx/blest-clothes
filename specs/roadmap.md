# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-17)
### Dónde quedamos
- **La 002 (gestión de catálogo) está terminada y mergeada en `develop`** (PR #8). Tiene 195 tests de backend y 109 de frontend en verde. El detalle está en `specs/002-gestion-catalogo/tasks.md`.
- **La identidad visual está implementada**, en la rama `feature/identidad-visual`, con el **PR a `develop` abierto** (2026-12-17).
  - Dirección **"Bordó satinado"**: bordó `#6B1530`, Bodoni Moda y Jost (lienzo con las propuestas: https://claude.ai/artifact/1sHsvct7sGqSGBNNgw9AzF).
  - Tokens por función en el `@theme`, con la paleta de Tailwind borrada.
  - Componentes base en `shared/ui/`: `appBoton`, `appEntrada`, `app-campo`, `appChip` y `app-logo`.
  - Todo el panel ya usa la identidad nueva.
  - 123 tests de frontend en verde. `/code-review` con 1 hallazgo (el orden del favicon), resuelto.
  - Detalle en `specs/identidad-visual/tasks.md`; decisiones en `MEMORY.md` (2026-12-17).
- `develop` todavía no se pasó a `main`.

### ⭐ Lo primero de la próxima sesión
1. **Mergear el PR de la identidad visual** con el CI en verde (lo hace el usuario). Después: tildar la T10 en `specs/identidad-visual/tasks.md` y marcar la identidad visual como ✅ en la tabla del MVP, en una rama nueva desde `develop`.
2. **Terminar la prueba manual a 360 px** (la T09 quedó parcial, ver los pendientes de abajo).
3. **Arrancar la 003 (catálogo público)**: spec y plan antes de escribir código. Usa los tokens y componentes de `shared/ui/` (el logo `grande`, los chips para talles y colores, la cursiva de Bodoni para títulos). La propuesta "A" del lienzo ya muestra cómo se ve el catálogo y el detalle de una prenda.

Para cada tarea, seguir el ciclo de `tasks.md`:
1. Preguntarle al usuario qué conceptos nuevos de la tarea no conoce, y explicarlos en el chat cuando él da el sí. Si dice "no expliques", se implementa directo.
2. Implementar, que el usuario revise, correr los tests y tildar.
3. Una tarea por vez, y commit solo cuando el usuario lo pida.
4. Al terminar cada tarea o hito, actualizar toda la documentación y la memoria (ver `CLAUDE.md`).

### Después
- **003: catálogo público con filtros.** Spec y plan antes de escribir código. Usa las prendas activas y las URLs públicas de las fotos de la 002.
- Cuando se quiera publicar: PR de `develop` a `main`.
- Los pendientes chicos de abajo, por ejemplo Prettier.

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
- [ ] **Identidad visual: terminar la prueba manual a 360 px** (la T09 quedó parcial). Revisar con DevTools a 360 px que ninguna pantalla del panel tenga scroll horizontal, que el foco se vea al recorrer con Tab, y que con "Slow 4G" el texto aparezca con la fuente de respaldo mientras cargan las fuentes. Hacerlo al arrancar la 003, que usa los mismos componentes.
- [ ] Reemplazar `public/favicon.ico` (es el de Angular; hoy es solo el respaldo del `favicon.svg`) cuando haya un logo definitivo.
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
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | ✅ (PR #8, 2026-12-18) |
| — | **Identidad visual** (antes de la 003): paleta de Blest (la elegimos nosotros; la dueña pide ajustes después), tipografía y logo en el `@theme` de `styles.css`, y componentes base en `shared/ui/` (botón, input, tarjeta) | `specs/identidad-visual/` | 🔨 (dirección "Bordó satinado"; implementada, PR a `develop` abierto) |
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

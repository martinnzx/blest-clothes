# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-18)
### Dónde quedamos
- **La 002 (gestión de catálogo) está terminada** (PR #8 y #9). La dueña ya puede cargar desde el celular:
  - las categorías, los talles y los colores;
  - las prendas, con su precio, variantes (talle, color y stock) y hasta 8 fotos;
  - el activar, desactivar y borrar de las prendas.
- **La identidad visual está terminada** (PR #10, 2026-12-18). Dirección "Bordó satinado":
  - bordó `#6B1530`, Bodoni Moda y Jost;
  - tokens por función en el `@theme`, con la paleta de Tailwind borrada;
  - componentes base en `shared/ui/`: `appBoton`, `appEntrada`, `app-campo`, `appChip` y `app-logo`;
  - todo el panel ya la usa.
  
  El detalle está en `specs/identidad-visual/`, y las decisiones en `MEMORY.md` (2026-12-17).
- **Tests:** 218 de backend y 162 de frontend (con la 003 implementada), en verde.
- `develop` todavía no se pasó a `main`.

### ⭐ Lo primero de la próxima sesión: la 003 (catálogo público con filtros)
**Rama nueva desde `develop`:** `feature/003-catalogo-publico`. Primero `spec.md`, después `plan.md` y `tasks.md`, cada uno aprobado por el usuario antes de pasar al siguiente. No se escribe código sin la spec y el plan aprobados.

Lo que ya existe y la 003 aprovecha:
- **Datos:**
  - las prendas con `activa`: solo las activas se muestran;
  - las variantes con su stock;
  - las fotos, con URL pública en `/api/public/fotos/**` y caché de 1 año;
  - la búsqueda sin tildes (`unaccent`) del listado admin (`PrendaSpecs`).
- **Falta en el backend:** endpoints públicos, sin token, para listar las prendas activas con filtros (por ejemplo, categoría, talle y color) y para ver el detalle de una. La spec decide qué se muestra:
  - ¿el stock exacto o solo "hay" o "no hay"?
  - ¿los talles y colores sin stock?
- **Diseño:** la propuesta "A. Bordó satinado" del lienzo (https://claude.ai/artifact/1sHsvct7sGqSGBNNgw9AzF) ya muestra la grilla del catálogo y el detalle de una prenda a 360 px:
  - el logo `grande`;
  - un título en cursiva de Bodoni (falta importar `@fontsource-variable/bodoni-moda/opsz-italic.css`);
  - chips para filtrar y para elegir el talle;
  - círculos para los colores;
  - el botón "Consultar por WhatsApp", que es de la 004 pero conviene dejarle el lugar.
- **Rendimiento (constitution §7):** las fotos van con `loading="lazy"`, `width` y `height`, y la meta es Lighthouse mobile ≥ 90 en Performance y Accessibility.

**En curso (2026-12-18):** rama `feature/003-catalogo-publico` creada y `spec.md` **aprobada** (decisiones en `MEMORY.md`, 2026-12-18). `plan.md` **aprobado**. `tasks.md` (13 tareas) **aprobado**. **El backend y el frontend de la 003 están implementados** (T01 a T11, 2026-12-18, un commit por tarea). Backend: `GET /api/public/prendas`, `/prendas/{id}` y `/filtros`, sin el número de stock. Frontend: la grilla en `/` (filtros en la URL, panel de talles y colores, "Ver más") y el detalle en `/prendas/:id` (fotos deslizables, talles y colores tachados, "¡Últimas unidades!"). 218 tests de backend y 162 de frontend en verde. **T12 hecha** (prueba a mano a 360 px OK; Lighthouse con `npm start`: Accessibility 100, Performance 60, a repetir con el build de producción). **Sigue la T13:** `/code-review`, documentación y PR a `develop`. La rama todavía no está subida. La prueba a 360 px de la identidad visual se postergó (el usuario no la ve necesaria ahora): queda en los pendientes chicos.

Para cada tarea, seguir el ciclo de `tasks.md`:
1. Preguntarle al usuario qué conceptos nuevos de la tarea no conoce, y explicarlos en el chat cuando él da el sí. Si dice "no expliques", se implementa directo.
2. Implementar, que el usuario revise, correr los tests y tildar.
3. Una tarea por vez, y commit solo cuando el usuario lo pida.
4. Al terminar cada tarea o hito, actualizar toda la documentación y la memoria (ver `CLAUDE.md`).

### Después
- **004: botón de WhatsApp** con el mensaje prearmado. Al terminar la 003 y la 004, la app ya se puede usar con clientas reales.
- Cuando se quiera publicar: PR de `develop` a `main`.
- Los pendientes chicos de abajo, por ejemplo Prettier.

### Notas técnicas de la 002 (algunas siguen vigentes para la 003 y la 005)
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
| — | **Identidad visual** (antes de la 003): paleta de Blest (la elegimos nosotros; la dueña pide ajustes después), tipografía y logo en el `@theme` de `styles.css`, y componentes base en `shared/ui/` (botón, input, tarjeta) | `specs/identidad-visual/` | ✅ (PR #10, 2026-12-18) |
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

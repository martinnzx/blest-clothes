# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-22)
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

**Flujo nuevo con dos agentes** (PR #14, mergeado el 2026-12-21):
- Claude Code planifica (spec, plan y tasks) y revisa (code review y cierre de la documentación).
- Antigravity implementa las tareas, de a una, y explica los conceptos nuevos antes de cada una.
- El contexto común pasó a `AGENTS.md` (raíz, `backend/` y `frontend/`), y los `CLAUDE.md` solo lo importan.
- Se trabaja en Orca, en el workspace principal, y las ramas se cambian con git.

El detalle está en `AGENTS.md` ("Roles") y en `MEMORY.md` (2026-12-21).

**004, botón de WhatsApp** (PR #15, mergeado el 2026-12-21):
- en el detalle, "Consultar por WhatsApp" abre `wa.me` con un mensaje que lleva el nombre, el precio, el talle y el color elegidos y el link de la prenda; sin stock dice "Consultar si vuelve a entrar";
- el pie del catálogo tiene "Escribinos por WhatsApp", con un mensaje general (no aparece en el admin);
- el número (`5493885255830`) y los textos viven en `frontend/src/app/features/catalogo/whatsapp.ts`;
- solo frontend, probado en un celular de verdad. El `/code-review` no tuvo hallazgos.

El detalle está en `specs/004-whatsapp/`, y las decisiones en `MEMORY.md` (2026-12-21).

**005, registro de ventas** ([PR #16](https://github.com/martinnzx/blest-clothes/pull/16), mergeado el 2026-12-21):
- la dueña registra ventas desde el celular (varias prendas, total editable, medio de pago opcional, fecha de hoy o anterior) y el stock baja solo;
- lista por período con el total cobrado, detalle y anulación, que devuelve el stock;
- lo vendido no se puede borrar, y el stock a mano ya no pisa un cambio hecho mientras tanto (CA-28, cambia la API de la 002);
- T01 a T09 las hizo Antigravity, y la T10, Claude Code: los 20 hallazgos de tres code reviews, todos corregidos.

El detalle está en `specs/005-ventas/`, y las decisiones en `MEMORY.md` (2026-12-21).

**006, dashboard y alertas de stock bajo** ([PR #17](https://github.com/martinnzx/blest-clothes/pull/17) mergeado el 2026-12-22):
- el inicio del panel muestra las prendas activas con 2 unidades o menos, las ventas de hoy y del mes, y las 5 más vendidas del mes, con un solo pedido (`GET /api/admin/dashboard`);
- se actualiza al entrar, al volver de otra app y al terminar una venta o un cambio de prenda. Si falla, conserva los datos con un aviso;
- la barra suma "Inicio", y el período de la lista de ventas vive en la URL;
- T01 a T07 las hizo Antigravity, y la T08, Claude Code: 4 hallazgos, todos corregidos.

El detalle está en `specs/006-dashboard/`, y las decisiones en `MEMORY.md` (2026-12-22).

**Con la 006, el MVP está completo.** Lo que sigue es cambiar la estética de la app.

**Rediseño visual, en exploración** (rama `feature/rediseno-visual`, sin código ni spec todavía):
- **Por qué:** al usuario la app le resulta muy genérica, con aspecto de hecha por IA. **La paleta de colores se mantiene.**
- **Diagnóstico de Claude Code:** Bodoni fina sobre fondo crema, chips y tarjetas redondeadas y mayúsculas espaciadas son la receta típica de la IA. Además, no se parece al Instagram de la marca (@blest_clothess):
  - logo serif grueso, casi sin espaciado;
  - fotos frente al espejo y prendas apoyadas en cemento;
  - encaje, lentejuelas, corazones difuminados y destellos;
  - flyers rosas con letras bordó enormes, y un tono joven y cercano.
- **Primera ronda, descartada:** [tres direcciones](https://claude.ai/artifact/VJ6kKZuUYkaQqB2QNxYw4y) ("A. Afiche", "B. Etiqueta" y "C. Encaje"). **Ninguna convenció al usuario.** Falta saber qué le gustó y qué no de cada una.
- **Referencias miradas:** Complot, Miaou, Réalisation Par y Paloma Wool.
- **Skills de diseño listas en Claude Code:** `frontend-design`, `impeccable` y `design-taste-frontend` (Taste Skill). El detalle está en `MEMORY.md` (2026-12-22).

Además:
- **Tests:** 291 de backend y 263 de frontend, en verde al cerrar la 006.
- **Git:** `develop` está al día con el PR #17. `feature/rediseno-visual` sale de ahí y por ahora solo tiene documentación. `develop` todavía no se pasó a `main`.
- **Base local:** hay 15 prendas de prueba y algunas ventas cargadas durante las pruebas manuales de la 005 y la 006. Las fotos de prueba son rectángulos rosas: para juzgar un diseño hacen falta fotos parecidas a las reales.

### ⭐ Lo primero de la próxima sesión
1. **Preguntarle al usuario qué le gustó y qué no** de las tres direcciones, y qué sitios o cuentas le gustan. Sin eso, otra ronda es adivinar.
2. **Segunda ronda de direcciones**, con las tres skills y la misma paleta, hasta que elija una.
3. Con la dirección elegida: `spec.md` → `plan.md` → `tasks.md` en `specs/rediseno-visual/`, cada uno aprobado. Implementa Antigravity.

### Después
1. **Deploy (Fase 6): el último paso.** Con tiempo, porque el usuario quiere aprender a desplegar. Antes va el límite de intentos de login.
2. **007, ganancia:** postergada por el usuario, sin fecha.
3. Los pendientes chicos de abajo, por ejemplo Lighthouse con el build de producción y Prettier.

### Notas técnicas de la 002 (algunas siguen vigentes para la 005)
Salió de los apuntes 14 a 20 y está verificado en el código y en los docs:
- **Variantes y ventas:** cuando las ventas (005) apunten a las variantes, borrar una variante va a chocar con la clave foránea. En la 002 la variante se borra del todo; → **resuelto en la 005:** una variante vendida no se puede quitar, queda con stock 0.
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
- [ ] **Identidad visual: terminar la prueba manual a 360 px** (la T09 quedó parcial). Revisar con DevTools a 360 px que ninguna pantalla del panel tenga scroll horizontal, que el foco se vea al recorrer con Tab, y que con "Slow 4G" el texto aparezca con la fuente de respaldo mientras cargan las fuentes. Postergada el 2026-12-18. Conviene hacerla con la prueba manual del rediseño visual, que va a cambiar estas pantallas.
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
| 004 | Botón WhatsApp con mensaje prearmado | `specs/004-whatsapp/` | ✅ (PR #15, 2026-12-21) |
| 005 | Registro de ventas | `specs/005-ventas/` | ✅ (PR #16, 2026-12-21) |
| 006 | Dashboard y alertas de stock bajo | `specs/006-dashboard/` | ✅ (PR #17, 2026-12-22) |
| — | **Rediseño visual** (después del MVP): otra estética para el catálogo y el panel, con la misma paleta | `specs/rediseno-visual/` (se crea con la spec) | ⬜ en exploración |

**Hito:** al terminar la 003 y la 004, la app ya se puede usar con clientas reales.

## Fase 6: Deploy
Es el último paso, después del rediseño visual. Se hace con tiempo y explicando cada concepto, porque el usuario no tiene experiencia en despliegue y quiere aprender.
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
- **007, ganancia** (pedida por el usuario el 2026-12-21; el 2026-12-22 la dejó para más adelante): precio de costo de cada prenda y ganancia por venta y por mes. Cada venta tiene que guardar el costo del momento, como ya hace con el precio. Las ventas anteriores a la 007 no van a tener ese dato: decidir en su spec si se estiman o quedan afuera.
- Límite de intentos de login (bloqueo temporal tras varios fallos). **Hacerlo antes del deploy (Fase 6).**

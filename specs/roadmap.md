# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-23)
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

**Rediseño visual: en desarrollo, 16 de 17 tareas** (rama `feature/rediseno-visual`, [PR #18](https://github.com/martinnzx/blest-clothes/pull/18) abierto). El diseño, la spec y el plan están aprobados. La **etapa 1** (piezas comunes) está terminada: logo en Gloock, íconos, pestañas y estilos base (T01), y las hojas y confirmaciones (T02). La **etapa 2** (marcos) también: encabezados, barra negra de cuatro, "Salir" con confirmación y el login con su estilo final (T03). La **etapa 3** (backend) también: foto mediana de 800 px (T04), `GET /api/public/inicio` (T05) y la foto en cada línea de una venta (T06). La **etapa 4** (clientas en el celular) también: el inicio nuevo y los links viejos (T07), el catálogo (T08) y la prenda (T09). La **etapa 5** (catálogo desde 1024 px) también (T10). La **etapa 6** (panel) también: el inicio (T11), la lista de prendas y "Nueva prenda" (T12), la prenda con el stock que se guarda solo (T13), las ventas por día y su detalle (T14), "Nueva venta" con el buscador a pantalla completa (T15) y las listas en pestañas (T16). **La T17, el cierre, está en curso**: pruebas en Chrome, Lighthouse, un `/code-review` la prueba manual y la revisión del código por los dos agentes, hechos y con los hallazgos corregidos. Faltan volver a probar "Buscar" en el iPhone y mergear el PR. La foto de la portada se carga después:
- **Por qué:** al usuario la app le resulta muy genérica, con aspecto de hecha por IA. **La paleta de colores se mantiene.**
- **Dónde verlo:** en un solo lienzo, que se puede usar como prototipo y es la fuente del diseño (los archivos con los que se generó no están en el repo):
  - [catálogo en celular](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-f) ("Versión F");
  - [catálogo en computadora](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-compu);
  - [panel en el celular](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-panel), con todas sus pantallas.
- **Referencias del usuario:** [Enbabia](https://www.enbabiabsas.com.ar/) (la que más le gustó, sobre todo el catálogo), [Cataleia](https://cataleia.com.ar/), [Lioness](https://lionessfashion.com/) y [Oh Polly](https://www.ohpolly.com/es). En las cuatro, la foto hace el diseño y el resto es neutro.
- **Cómo es el catálogo, a 390 px** (los cambios del panel y de computadora están en `MEMORY.md`, 2026-12-22):
  - **Inicio:** cinta casi negra ("Envíos a todo el país. Comprás por WhatsApp"), logo, foto de portada con título, cuatro categorías con foto, "Recién llegadas" (se desliza) y "Ver todo el catálogo".
  - **Catálogo:** buscador, categorías como pestañas, Ordenar, Filtrar (se abre como una hoja desde abajo) y grilla de 2 columnas.
  - **Prenda:** fotos que se deslizan, con el borde de la siguiente a la vista y puntitos; nombre, precio, color, talle, aviso de última unidad, descripción y envíos.
  - **Barra fija abajo**, casi negra con íconos blancos: Inicio, Catálogo, Buscar y WhatsApp. En la prenda la reemplaza "Consultar por WhatsApp".
  - **Sin** pie de página, fondos rosas ni miniaturas.
- **Letras:** Gloock en el logo, Bodoni Moda cursiva en la portada y los títulos, y Jost en todo lo demás, incluidos los nombres y los precios.
- **Colores:** `tinta` en la barra y la cinta, `marca` en los botones y lo seleccionado, `fondo` de base.
- **Lo que se descartó:** las direcciones A, B y C (primera ronda), D y E (segunda), y la barra bordó, clara o chocolate. Los motivos están en `MEMORY.md` (2026-12-22).

Además:
- **Tests:** 299 de backend (al cerrar la T06 del rediseño) y 401 de frontend (durante la T17), en verde.
- **Git:** `develop` está al día con el PR #17. `feature/rediseno-visual` sale de ahí y tiene la documentación, las tareas terminadas y los arreglos de la T17. Está subida a GitHub, con el [PR #18](https://github.com/martinnzx/blest-clothes/pull/18) a `develop` abierto. `develop` todavía no se pasó a `main`.
- **Base local:** hay 15 prendas de prueba y algunas ventas cargadas durante las pruebas manuales de la 005, la 006 y el rediseño (varias, anuladas), entre ellas "Prueba cel". El usuario prefirió no limpiarlas. Las fotos de prueba son rectángulos rosas: para juzgar un diseño hacen falta fotos parecidas a las reales.

### ⭐ Lo primero de la próxima sesión
1. **Probar "Buscar" desde el inicio en el iPhone:** tiene que abrir el teclado, y lo que se escriba enseguida tiene que quedar en el buscador. Es lo único de los arreglos de la revisión que depende de un iPhone de verdad.
2. **Mergear el [PR #18](https://github.com/martinnzx/blest-clothes/pull/18)**, con el CI en verde, y cerrar la T17. La revisión del código por los dos agentes está terminada (`specs/rediseno-visual/revision.md`). La foto de la portada no lo frena, porque `develop` no es producción.
3. **Empezar la 008, portada editable desde el panel**, en una rama nueva desde `develop`: primero la spec.

**Para preguntarle a la dueña:** qué fotos puede usar en la web, y cuál va en la portada (vertical). El usuario la va a cargar después: tiene que estar antes del deploy, y con ella hay que repetir el Lighthouse del inicio. Algunas de su Instagram parecen ser de proveedores o de otras marcas.

### Después
1. **008, portada editable desde el panel:** la dueña sube la foto, escribe el título y elige a qué categoría lleva. Es la feature que sigue al rediseño.
2. **Deploy (Fase 6): el último paso.** Con tiempo, porque el usuario quiere aprender a desplegar. Antes va el límite de intentos de login.
3. **009, mejoras de ventas:** número, motivo de anulación, y devoluciones y cambios. Lo que hay que definir está en su sección, más abajo. Falta decidir si va antes o después de la 008 y del deploy.
4. **007, ganancia:** postergada por el usuario, sin fecha. Va después de la 009.
5. Los pendientes chicos de abajo, por ejemplo Prettier.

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
- [x] (Hecha el 2026-12-23, en la T17 del rediseño.) **Identidad visual: terminar la prueba manual a 360 px** (la T09 quedó parcial). Revisar con DevTools a 360 px que ninguna pantalla del panel tenga scroll horizontal, que el foco se vea al recorrer con Tab, y que con "Slow 4G" el texto aparezca con la fuente de respaldo mientras cargan las fuentes. Postergada el 2026-12-18. Conviene hacerla con la prueba manual del rediseño visual, que va a cambiar estas pantallas.
- [x] (Hecho el 2026-12-23, en la T17 del rediseño: 96 o más.) **Lighthouse de la 003 con el build de producción** (`npm run build` y servir `dist/`): con `npm start` dio Performance 60 (sin minificar). La meta es ≥ 90 (constitution §7).
- [ ] Reemplazar `public/favicon.ico` (es el de Angular; hoy es solo el respaldo del `favicon.svg`) cuando haya un logo definitivo.
- [ ] Los tests del backend escriben fotos en `backend/data/fotos`, la carpeta de desarrollo, y dejan 3 sueltas por corrida: usar una carpeta temporal en los tests.
- [x] (Hecho el 2026-12-23: solo marca rasgos del diseño aprobado.) **Pasar `impeccable detect` por las pantallas del rediseño** del catálogo (T01 a T10). El usuario pidió que las skills de diseño se usen de verdad. En el panel (T11 a T16) ya se corrió: marca el fondo crema, que es la paleta de Blest, y la primera foto pegada al borde en una prenda, que es así en el lienzo. A más tardar, en la T17.
- [ ] Tres tests del panel esperan 350 ms a una búsqueda que tarda 300, y pueden fallar si la compu o el CI están cargados: `prendas/lista/lista.spec.ts` y dos en `ventas/nueva/nueva.spec.ts`. Usar `vi.waitFor`, como ya se hizo en `grilla.spec.ts` (2026-12-23).
- [ ] Probar en un Android de verdad, antes del deploy: que la barra de abajo vuelva al cerrar el teclado y al girar el celular (`Teclado`), y el Atrás con una hoja abierta. Todo se probó en un iPhone 13 (2026-12-23).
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
| — | **Rediseño visual** (después del MVP): otra estética para el catálogo y el panel, con la misma paleta | `specs/rediseno-visual/` | 🔨 16 de 17 tareas, PR #18 abierto |
| 008 | **Portada editable** (después del rediseño): foto, título y categoría de la portada, desde el panel | se crea con la spec | ⬜ |
| 009 | **Mejoras de ventas** (pedidas por el usuario el 2026-12-23): número de venta, motivo de anulación, y devoluciones y cambios. Ver "009" más abajo | se crea con la spec | ⬜ |

**Hito:** al terminar la 003 y la 004, la app ya se puede usar con clientas reales.

## 009: mejoras de ventas (para su spec)
Pedidas por el usuario el 2026-12-23. Va en su propia rama, con su spec. Lo que sigue son las ideas y la recomendación de Claude Code, **sin decidir**.

1. **Número de venta**, en la lista ("Venta 20, 2 prendas, anulada") y en el detalle.
   - Nunca se reutiliza: si se anula la 100, la próxima es la 101.
   - Conviene un número propio, consecutivo y sin saltos, y no el `id`: Postgres puede saltear varios `id` de golpe si se apaga mal.
   - El usuario lo quería para saber cuántas ventas hace la dueña. El número **no** sirve para eso, porque incluye las anuladas: para eso ya está el resumen de cada período, que no las cuenta.
   - **Para definir:** cómo se numeran las ventas que ya existen, y si el orden es el de carga (lo recomendado) o el de la fecha.
2. **Motivo de anulación**, opcional. Conviene que sean opciones para tocar y no un texto libre, que casi nadie completa desde el celular. Es lo menos urgente.
   - **Para definir:** qué opciones ("Error de carga", "Se arrepintió", "Otro"), si "Otro" deja escribir, y si el motivo se ve en la lista o solo en el detalle.
3. **Devoluciones y cambios de una parte de la venta** (por ejemplo, se lleva 4 prendas y devuelve o cambia una). Es lo más importante y lo más grande. Hoy hay que anular la venta entera y cargarla de nuevo con lo que se quedó, poniendo la fecha original.
   - La idea: registrar la devolución aparte (qué prendas, cuánta plata, si vuelven al stock) sin modificar la venta. Un cambio es una devolución más una venta nueva, relacionadas.
   - **Para preguntarle a la dueña:**
     - ¿Cada cuánto le pasa? Si son dos veces al año, puede alcanzar con lo de hoy.
     - ¿Devuelve la plata o solo cambia?
     - ¿Qué hace si hay diferencia de precio? ¿Y si la venta tenía un descuento?
     - ¿La prenda puede volver fallada? En ese caso no vuelve al stock.
     - ¿Se descuenta del mes de la venta o del mes de la devolución?
   - Cambia el total cobrado, "Más vendidas" y el inicio del panel (005 y 006). Va antes de la 007 (ganancia), que depende de esto.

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

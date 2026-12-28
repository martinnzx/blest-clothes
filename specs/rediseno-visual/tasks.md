# Tareas: Rediseño visual

**Estado:** ✅ terminada, 17 de 17, [PR #18](https://github.com/martinnzx/blest-clothes/pull/18) mergeado (2026-12-23) · **Spec:** [`spec.md`](spec.md) · **Plan:** [`plan.md`](plan.md) · **Rama:** `feature/rediseno-visual` · **Implementa:** Claude Code

## Cómo se trabaja
- Una tarea por vez, y se espera la revisión del usuario antes de la siguiente.
- En esta feature los conceptos **no** se explican antes de cada tarea, por pedido del usuario (2026-12-22): se implementa directo. 💡 marca las que traen uno nuevo, por si pregunta.
- Al terminar cada tarea se le da un resumen breve y se hace el commit.
- **El diseño se lee del lienzo** (slug `95c85388-4732-485a-b22f-ebd64b9a239e`), con `read_file` y la ruta `project/<archivo>.dc.html` que indica cada tarea. De ahí salen medidas, textos y SVG. Los colores en hexadecimal se pasan a los tokens del `@theme`. Si el lienzo y la spec se contradicen, vale la spec.
- Las fotos del lienzo no se bajan al repo.
- Pruebas: `cd frontend && npm test` y `npm run build`; `cd backend && ./mvnw verify` (con Docker corriendo). Los tests que ya existen se adaptan **sin borrar lo que comprueban**.
- 📱: además se prueba a 320, 360 y 390 px, sin scroll horizontal y con 44×44 px para tocar.
- **En toda tarea de una pantalla** se cumplen también CA-56 (no mandar dos veces, error y reintento), CA-57 (recargar conserva todo) y CA-58 (carga, error y lista vacía).
- Al terminar: se tilda, se anota el resultado debajo y se actualiza la documentación que cambió.

Los archivos van desde `frontend/src/app/` o `backend/src/main/java/com/blest/`, según la tarea.

## Etapa 1: Piezas comunes

- [x] **T01: Letra del logo, íconos, pestañas y estilos base**
  - **Archivos:** `frontend/package.json`, `frontend/src/styles.css`, `shared/ui/logo.ts`, `shared/ui/icono.ts` y `shared/ui/pestana.ts` (nuevos), y los ajustes de `boton.ts`, `chip.ts`, `entrada.ts`, `campo.ts` y `miniatura.ts`.
  - **Qué hacer:** instalar `@fontsource/gloock` y sumar `--font-logo`. `app-icono` con los SVG del lienzo, por nombre, siempre `aria-hidden`. `appPestana` para `button` y `a`, con la seleccionada en `marca` y subrayada. En `styles.css`: las sombras para texto sobre foto, con el contraste sobre blanco calculado y anotado, y la regla de `prefers-reduced-motion`. Los componentes base toman las medidas del lienzo sin cambiar cómo se usan (CA-1 a CA-4).
  - **Diseño:** `F-catalogo`, `F-inicio`, `P-prendas`, `P-nueva`.
  - **Cómo se prueba:** specs de `logo`, `icono`, `pestana` (seleccionada con `aria-pressed` o `aria-current`) y los que ya existen.
  - **Terminada cuando:** la app se ve con el logo nuevo, los tests y el build están en verde, y la dependencia está justificada en `MEMORY.md`.
  - **Resultado (2026-12-22):** 274 tests de frontend y el build, en verde. Recorrida la app entera a 320, 360 y 390 px (12 pantallas): sin scroll horizontal, sin textos cortados y sin nada para tocar de menos de 44 px.
    - **Piezas:** `app-icono` con los 17 íconos del lienzo; `appPestana`; `app-logo` en tres tamaños (`chico`, `mediano` y `grande`); `app-miniatura` vertical 4:5, en `chica` (72×90) y `grande` (104×130).
    - **`styles.css`:** `sombra-portada` y `sombra-categoria` (T07) y `tachado`, la línea que cruza un talle sin stock. Las dos sombras ya incluyen el padding de arriba.
    - **Diferencia con el lienzo:** la sombra de la portada es más oscura. Con la del lienzo, el título sobre una foto blanca daba 1,65:1, y CA-3 pide 3:1. Ahora da 3,6:1.
    - **Los botones de ancho completo miden 52 px.** El lienzo usa 48, 52 y 54 según la pantalla, y se unificó.
    - **Hallazgo corregido:** al darle un ancho mínimo, el chip se achicaba en la fila de categorías y los textos se pisaban. Los tests no lo veían; se notó en las capturas.
    - **A la espera de su pantalla:** los títulos siguen sin cursiva, los precios grandes en Bodoni y los botones con flechas de texto. Se cambian de la T07 a la T16.

- [x] **T02: 💡 Hojas y confirmaciones**
  - **Archivos:** `shared/ui/hoja.ts`, `shared/ui/confirmacion.ts` (nuevos), sus specs, `styles.css` y `features/catalogo/grilla/panel-filtros.ts`.
  - **Qué hacer:** `app-hoja` sobre `<dialog>` y `showModal()`: se cierra tocando afuera, con "Volver" o con Escape, y la pantalla de atrás queda quieta (CA-55). Servicio `Confirmacion.preguntar({ titulo, detalle, accion, peligro })`, que devuelve `Promise<boolean>`, y su componente anfitrión. Al cambiar de pantalla responde `false`. El panel de filtros pasa a usar `app-hoja`.
  - **Diseño:** la hoja de `P-detalle` y la de `P-inicio` ("Salir").
  - **Cómo se prueba:** specs: confirmar, cancelar, Escape, tocar afuera, cambiar de ruta y dos preguntas seguidas. Los de filtros siguen pasando (jsdom: ver `grilla.spec.ts` para `showModal`).
  - **Terminada cuando:** los filtros del catálogo abren en la hoja nueva y todo está en verde. Los `window.confirm` se reemplazan en las tareas de cada pantalla.
  - **Resultado (2026-12-22):** 288 tests de frontend y el build, en verde. Probado en Chrome a 320, 360 y 390 px: Escape, tocar afuera, el Atrás, Tab (nunca llega a la pantalla de atrás), el foco que vuelve al botón "Filtros", la pantalla de atrás quieta y sin animación con "menos movimiento". A 1280 px la hoja va centrada, como antes.
    - **`app-hoja`:** `abrir()`, `cerrar()` y la salida `cerrada`. El título va adentro, y la hoja recibe su `id`.
    - **`<app-confirmacion>`** quedó puesto en el marco del panel (`admin/layout`), listo para "Salir" en la T03. Fuera del panel no hay quien muestre la pregunta.
    - **Variante nueva de `appBoton`:** `peligro-lleno`, el botón rojo que confirma. Los dos botones de la hoja miden lo mismo (en el lienzo, el rojo es un poco más ancho).
    - **Hallazgo corregido:** el navegador avisa un instante después que la hoja se cerró, y ese aviso contestaba "no" a la pregunta siguiente si llegaba justo. Lo encontró un test.
    - **Para los tests:** `src/testing/dialogo-de-prueba.ts` (`simularDialogo` y `apretarEscape`) reemplaza al arreglo que estaba en `grilla.spec.ts`.
    - **Ojo al reemplazar cada `window.confirm`:** no frena el código. Después de la respuesta hay que volver a mirar si la acción sigue teniendo sentido.
    - Los textos del panel de filtros ("Aplicar", ✕) se cambian en la T08.

## Etapa 2: Marcos

- [x] **T03: 📱 Encabezados, barras y acción fija**
  - **Archivos:** `app.html`, `app.ts`, `features/catalogo/layout/`, `features/admin/layout/`, `features/admin/login/`, `shared/ui/barra.ts` y `shared/ui/accion-fija.ts` (nuevos), y sus specs.
  - **Qué hacer:** `app.html` queda solo con el `router-outlet`, y cada marco pone su encabezado y su `app-barra`. Catálogo: Inicio, Catálogo, Buscar y WhatsApp (mensaje general de la 004), sin pie. Panel: encabezado blanco fijo con línea, ícono "Salir" con `Confirmacion` (solo en Inicio, Prendas, Ventas y Listas; en las demás, la flecha para volver) y barra de cuatro. `app-accion-fija` **saca** la barra del DOM mientras existe. Respetar la zona segura del iPhone y dejar lugar para que la barra no tape el final. Login con su estilo final. Cubre CA-14, CA-16, CA-17 y CA-32 a CA-34. Hasta la T07, Inicio y Catálogo apuntan los dos a `/`.
  - **Diseño:** `F-inicio`, `P-inicio`, `P-detalle`, `P-login`.
  - **Cómo se prueba:** specs de los dos marcos: destinos, activo con `aria-current`, "Salir" pregunta y solo cierra la sesión al confirmar, la barra desaparece con la acción fija y vuelve sin ella.
  - **Terminada cuando:** todas las pantallas viejas se usan bien dentro de los marcos nuevos.
  - **Resultado (2026-12-23):** 297 tests de frontend y el build, en verde. Recorridas en Chrome 11 pantallas a 320, 360 y 390 px: sin scroll horizontal, sin nada de menos de 44 px, la barra no tapa el final y cada pantalla tiene un solo `h1`. "Salir" probado de punta a punta.
    - **Encabezado del panel:** cada ruta dice en su `data` (tipo `EncabezadoPanel`) si lleva flecha para volver y título. Sin nada, van el logo y "Salir".
    - **`app-barra`** recibe los cuatro destinos; **`app-accion-fija`** saca la barra mientras existe. Las dos reservan su lugar para no tapar el final. La acción fija todavía no la usa ninguna pantalla (T09, T12 y T15).
    - **El `h1` de cada pantalla es su título.** Antes era el logo, y los títulos eran `h2`.
    - **Hallazgo corregido:** al tocar "Catálogo" con una búsqueda puesta, la grilla se limpiaba pero el buscador seguía mostrando el texto viejo.
    - **Hasta la T07** la barra marca "Catálogo", porque Inicio lleva a la misma pantalla. "Buscar" conserva los filtros, y el foco en el buscador se suma en la T08.
    - **Para la T10:** desde 1024 px se sigue viendo la barra de abajo.

## Etapa 3: Backend

- [x] **T04: Foto mediana**
  - **Archivos:** `catalogo/foto/ProcesadorImagen.java`, `catalogo/foto/FotoUrls.java`, `catalogo/service/FotoService.java`, `catalogo/publico/CatalogoService.java`, y sus tests.
  - **Qué hacer:** generar una mediana de hasta 800 px (`<clave>-med.jpg`), guardarla y borrarla junto con las otras dos, también en la compensación y al borrar la prenda. `PrendaPublicaTarjeta.portadaUrl` pasa a ser la mediana (CA-5). En la carpeta local de fotos, copiar una sola vez cada `<clave>.jpg` como `<clave>-med.jpg` si no existe (comando a mano, no código; anotarlo abajo).
  - **Cómo se prueba:** `./mvnw verify`: tamaño y proporción de la mediana, una foto más chica que 800 px no se agranda, y borrar no deja archivos.
  - **Terminada cuando:** la grilla local muestra las medianas sin fotos rotas.
  - **Resultado (2026-12-23):** 291 tests de backend, en verde. En la base local, las 13 prendas del catálogo muestran su mediana.
    - **Comando para las fotos que ya estaban** (se corrió una vez, desde `backend/data/fotos`): `for f in *.jpg; do case "$f" in *-min.jpg|*-med.jpg) ;; *) cp -n "$f" "${f%.jpg}-med.jpg";; esac; done`. Son copias de la grande, así que pesan más que una mediana de verdad.
    - **Hallazgo, de antes:** al correr los tests del backend quedan 3 fotos sueltas en `backend/data/fotos`, la carpeta de desarrollo. No rompe nada; anotado en los pendientes del roadmap.

- [x] **T05: 💡 `GET /api/public/inicio`**
  - **Archivos:** `catalogo/publico/InicioPublico.java` (nuevo), `CatalogoController.java`, `CatalogoService.java`, `PrendaPublicaDetalle.java`, `catalogo/repository/CategoriaRepository.java`, e `InicioPublicoIntegrationTest` (nuevo).
  - **Qué hacer:** el contrato está en `plan.md`. Consulta nativa con `DISTINCT ON`: por categoría, la prenda activa más nueva, primero las que tienen stock, con su foto principal y la cantidad de prendas activas. `recienLlegadas`: 5, con el mismo orden y armado que `listar`. El detalle público suma `categoriaId` (CA-28). RN-2, RN-3 y RN-4.
  - **Cómo se prueba:** `./mvnw verify`, con los casos de "Tests" del plan.
  - **Terminada cuando:** responde sin token, sin número de stock y con listas vacías si no hay datos.
  - **Resultado (2026-12-23):** 298 tests de backend, en verde (7 nuevos en `InicioPublicoIntegrationTest`). Son 4 consultas chicas, sin importar cuántas categorías haya.
    - El armado de las tarjetas (portada y "sin stock") quedó en un solo método, que usan `listar` y `inicio`.
    - El detalle público suma `categoriaId`. El tipo del frontend se actualiza en la T09, que es la que lo usa.

- [x] **T06: Foto en el detalle de una venta**
  - **Archivos:** `ventas/dto/VentaDetalleResponse.java`, `ventas/service/VentaConsultaService.java`, y sus tests.
  - **Qué hacer:** `portadaUrl` (miniatura o `null`) en cada línea, con `buscarPortadas` y una sola consulta para toda la venta (CA-49).
  - **Cómo se prueba:** `./mvnw verify`: con foto, sin fotos, dos líneas de la misma prenda y prenda inactiva.
  - **Terminada cuando:** los tests están en verde. Si registrar o anular devuelven el mismo DTO, también llevan la foto.
  - **Resultado (2026-12-23):** 299 tests de backend, en verde (uno nuevo y otro ampliado). Registrar y anular también devuelven la foto. Probado con ventas de la base local.
    - Fuera de los archivos previstos: `Venta.idsDePrendas()`, `VentaService` (por registrar y anular) y `PrendaRepository.clavesDePortada()`, que arma el mapa de fotos y ahora también usa el catálogo. El dashboard sigue con su propia copia de ese armado.
    - La pantalla todavía no muestra la foto: el frontend de las ventas se hace en su tarea.

## Etapa 4: Clientas en el celular

- [x] **T07: 📱💡 Rutas e inicio del catálogo**
  - **Archivos:** `app.routes.ts`, `features/catalogo/inicio/`, `features/catalogo/portada.ts` y `features/catalogo/link-viejo-guard.ts` (nuevos), `catalogo-api.ts`, `catalogo-estado.ts`, `layout/`, `detalle/`, `frontend/public/` (portada provisoria), y sus specs.
  - **Qué hacer:** el inicio en `/` y la grilla en `/prendas`. El guard redirige solo si la URL trae `q`, `categoriaId`, `talleId`, `colorId` u `orden`, y conserva todos los parámetros. Revisar todos los links internos a `/`. La pantalla lleva cinta, portada, hasta cuatro categorías, recién llegadas y "Ver todo el catálogo", con carga, error y vacío; corte a los 30 segundos. Los datos quedan en `CatalogoEstado`: al volver se muestran y se actualizan por atrás. Portada provisoria: una imagen lisa bordó, no una foto de Instagram. Cubre CA-6 a CA-13 y CA-20 a CA-22.
  - **Diseño:** `F-inicio`, `F-inicio-completo`.
  - **Cómo se prueba:** specs del guard (filtros, `fbclid`, los dos juntos) y del inicio (4, 3, 1 y 0 categorías; categoría de la portada ausente; error y reintento; sin prendas; volver).
  - **Terminada cuando:** un link viejo con filtros y uno de una prenda abren bien en el navegador.
  - **Resultado (2026-12-23):** 317 tests de frontend, en verde (20 nuevos). Revisado en Chrome a 320, 360, 390 y 768 px: sin desborde, sin objetivos de menos de 44 px y sin textos cortados. Un link viejo llega a `/prendas` con sus filtros, `fbclid` abre el inicio, y al volver de una prenda quedan el scroll y la fila de recién llegadas en su lugar.
    - Fuera de los archivos previstos: `grilla/tarjeta.ts` tomó acá el estilo nuevo, porque el inicio la usa; `core/api/espera.ts` (el corte de 30 segundos, que estaba en las ventas del panel) y `shared/datos-de-ruta.ts` (lo que cada ruta le dice a su marco, que ya usaba el panel).
    - Mientras los datos cargan, la portada dice "Ver vestidos", pero todavía lleva al catálogo sin filtro: el id de la categoría llega con ellos.

- [x] **T08: 📱 Catálogo**
  - **Archivos:** `features/catalogo/grilla/` (con `tarjeta` y `panel-filtros`), `layout/`, y sus specs.
  - **Qué hacer:** buscador, pestañas de categorías, Ordenar, Filtrar con la cantidad, grilla de 2 columnas y "Ver más prendas". "Buscar" lleva a `/prendas` y enfoca el buscador; si ya está ahí, sube y conserva los filtros. Entre 640 y 1023 px, más columnas. La lógica de la 003 no cambia. Cubre CA-15, CA-18, CA-19 y CA-31.
  - **Diseño:** `F-catalogo`, `F-catalogo-completo`, `F-filtros`.
  - **Cómo se prueba:** los specs de la grilla siguen comprobando lo mismo, más el foco desde el inicio y desde el catálogo.
  - **Terminada cuando:** buscar, filtrar, ordenar, "Ver más" y volver desde una prenda andan como antes.
  - **Resultado (2026-12-23):** 320 tests de frontend, en verde (3 nuevos). Revisado en Chrome de 320 a 800 px (2, 3 y 4 columnas), sin desborde ni objetivos chicos. "Buscar" enfoca desde el inicio y desde el catálogo, y al volver de una prenda quedan las prendas cargadas y el scroll.
    - "Ordenar" es el `select` nativo, invisible sobre el botón: se abre la lista del celular. El orden elegido se ve al abrirla.
    - La categoría elegida se desliza sola hasta quedar a la vista: al llegar desde el inicio puede ser una de las que no entran.
    - "Limpiar filtros" sigue a la vista cuando hay algo que limpiar (CA-10 de la 003), aunque el lienzo no lo dibuja.
    - Queda para la T17: comprobar en un iPhone si "Buscar" abre el teclado al venir desde otra pantalla.

- [x] **T09: 📱 Prenda**
  - **Archivos:** `features/catalogo/detalle/`, `catalogo-estado.ts`, y sus specs.
  - **Qué hacer:** fotos con el borde de la siguiente a la vista y puntitos (con una sola, ancho completo y sin puntitos), datos en el orden del lienzo, envíos y "Ver más <categoría>". WhatsApp en `app-accion-fija`, solo con la prenda cargada. Volver lleva al inicio o al catálogo, según de dónde vino. Cubre CA-23 a CA-28.
  - **Diseño:** `F-prenda`, `F-prenda-completa`.
  - **Cómo se prueba:** los specs de la 003 y la 004 siguen comprobando lo mismo, más: una foto, estados con la barra normal, volver desde cada origen y desde un link directo.
  - **Terminada cuando:** el mensaje de WhatsApp lleva el talle y el color elegidos, igual que antes.
  - **Resultado (2026-12-23):** 324 tests de frontend, en verde (4 más). Revisado en Chrome a 320, 360, 390 y 768 px, con varias fotos, con una sola, sin stock y con una prenda que no existe. "Volver" regresa al inicio o al catálogo con su scroll, también después de recargar la prenda.
    - **Cómo sabe de dónde vino:** la tarjeta lo anota en el historial del navegador, en lugar de la memoria de la 003 ("¿pasó por la grilla?"). Aquella fallaba si se entraba directo a una prenda, se iba al inicio y se volvía con el Atrás: "Volver" salía del sitio.
    - El aviso pasa a decir "Última unidad en este talle y color", como en el lienzo.

## Etapa 5: Clientas en la computadora

- [x] **T10: Catálogo desde 1024 px**
  - **Archivos:** `features/catalogo/` (`layout`, `inicio`, `grilla`, `detalle`) y `grilla/opciones-filtro.ts` (nuevo).
  - **Qué hacer:** navegación arriba, sin barra abajo ni WhatsApp en el encabezado de una prenda; portada al lado de las categorías; filtros a la izquierda, que aplican al instante, con las mismas opciones que la hoja; fotos al lado de los datos, con botones para pasarlas. Cubre CA-29 y CA-30.
  - **Diseño:** `C-inicio`, `C-catalogo`, `C-prenda`.
  - **Cómo se prueba:** specs de `opciones-filtro` en los dos usos y de los botones de fotos. A mano a 1023, 1024 y 1440 px, y con el teclado.
  - **Terminada cuando:** las tres pantallas coinciden con el lienzo y el celular no cambió.
  - **Resultado (2026-12-23):** 331 tests de frontend, en verde (7 más), y `npm run build` sin avisos. Revisado en Chrome a 360, 1023, 1024 y 1440 px, sin desborde ni objetivos chicos; con Tab, el foco se ve en todo el recorrido.
    - Talles y colores son un solo componente (`app-opciones-filtro`): la hoja junta los toques en un borrador y la columna los aplica en el momento.
    - Al filtrar, la página ya no salta arriba: en la columna se perdían de vista los colores.
    - De 1024 a 1279 px la grilla es de 3 columnas, y desde 1280, de 4. El lienzo cambia en 1180; se usó el corte de Tailwind.
    - En la computadora, la prenda conserva la flecha para volver sobre la foto, igual que en el celular.
    - Las fotos de prueba son rectángulos: falta mirarlo con fotos reales (T17).

## Etapa 6: Panel

**Terminada el 2026-12-23.** Lo que sigue es de antes de empezarla, y queda como referencia (ya no hay ningún `window.confirm`):
- **El marco ya está hecho** (T03, `features/admin/layout/`): encabezado, flecha para volver o "Salir", barra y las hojas de confirmación. Cada ruta le dice qué mostrar en su `data` (`EncabezadoPanel`, en `app.routes.ts`). Lo que sigue viejo es lo de adentro de cada pantalla.
- **Piezas para usar, no repetir** (`shared/ui/`): `appPestana`, `app-hoja`, `Confirmacion`, `app-accion-fija` (saca la barra sola; va última), `app-icono` y las de antes. El ejemplo de uso está en el comentario de cada una. En los tests que abren una hoja se usa `simularDialogo` (`src/testing/`).
- **Quedan 6 `window.confirm`:** `prendas/editar/editar.ts`, `editar/fotos/fotos.ts` y `editar/variantes/variantes.ts` (T13); `ventas/detalle/detalle.ts` (T14); `ventas/nueva/nueva.ts` (T15), y `listas/lista-editable/lista-editable.ts` (T16).
- **Cuidado al cambiarlos:** `Confirmacion.preguntar` no frena el código como `window.confirm`. Mientras la hoja está abierta los datos pueden cambiar, así que después del `await` hay que volver a leerlos.
- **La foto de cada línea de una venta ya la manda el backend** (`portadaUrl`, T06), pero el frontend todavía no la lee: en la T14 hay que sumarla a `LineaVentaDetalle` (`ventas-api.ts`).
- **El panel no cambia en computadora:** sigue en una columna angosta (RN-7).
- **Los tests se corren en dos mitades a la vez**, en unos 25 segundos: `npm test -- --watch=false --include "src/app/features/catalogo/**/*.spec.ts"` y la misma con `--exclude`.
- **Punto de partida:** a 320 y 360 px, ninguna pantalla del panel tiene scroll horizontal ni botones de menos de 44 px (el detalle de una venta, medido solo a 360; Talles y Colores usan la misma pantalla que Categorías y no se midieron aparte).

- [x] **T11: 📱 Inicio del panel**
  - **Archivos:** `features/admin/panel/` (con `alertas`), y sus specs.
  - **Qué hacer:** "Hoy" con fecha de Argentina, total, cantidad y "Nueva venta"; "Para reponer" como fila de fotos con "Ver las N" y "Ver menos"; "Este mes"; más vendidas, y "Cargar una prenda". Lo demás de la 006 no cambia. Cubre CA-37 a CA-42.
  - **Diseño:** `P-inicio`, `P-inicio-completo`.
  - **Cómo se prueba:** los specs de la 006 adaptados, más: más de dos talles, más de 5 prendas, todo a la vista (sin botón), y los dos botones andando con carga y con error.
  - **Terminada cuando:** nunca se ve "$ 0" sin datos, y los totales abren Ventas con su período.
  - **Resultado (2026-12-23):** 335 tests de frontend, en verde (4 más). Revisado en Chrome a 320, 360, 390 y 1280 px, con datos, cargando, con error y con datos viejos: sin desborde ni objetivos chicos. `impeccable detect` solo marca el fondo crema, que es la paleta de Blest.
    - **Piezas nuevas** en `shared/ui/`: `appTitulo` (los títulos del panel) y `app-fallo` (el error con "Reintentar"). `app-miniatura` suma el tamaño `completa`.
    - **El marco del panel ya no pone márgenes:** los pone cada pantalla, porque las fotos llegan al borde.
    - **La fecha de "Hoy" es la de los datos que se ven.** Si a la mañana no se pudo actualizar, no dice que las ventas de ayer son de hoy.
    - Con una sola prenda para reponer y más de dos talles, el botón dice "Ver todo" en lugar de "Ver las 1".

- [x] **T12: 📱 Lista de prendas y Nueva prenda**
  - **Archivos:** `features/admin/prendas/lista/`, `features/admin/prendas/editar/`, y sus specs.
  - **Qué hacer:** categorías como pestañas, estado como chips, marca solo en las inactivas y estados de siempre. En "Nueva prenda", "Crear prenda" en `app-accion-fija`. Cubre CA-35 (prenda) y CA-43.
  - **Diseño:** `P-prendas`, `P-nueva`.
  - **Cómo se prueba:** los specs que ya existen, más las pestañas y la marca de inactiva.
  - **Terminada cuando:** se puede crear una prenda desde cero a 360 px.
  - **Resultado (2026-12-23):** 338 tests de frontend, en verde (3 más). Revisado en Chrome a 320, 360 y 390 px, y creada una prenda desde cero a 360 px (después se borró). Sin desborde ni objetivos chicos.
    - **Los filtros de la lista viven en la URL** (`?q=&categoriaId=&estado=inactivas`), como en el catálogo. Antes se perdían al recargar o al volver de una prenda (CA-57). Tocar "Prendas" en la barra los limpia.
    - **La categoría ya no se lee en cada prenda** (CA-28 de la 002): el lienzo la reemplaza por las pestañas.
    - **Al crear con datos que faltan, el foco va al primer campo mal:** con el botón fijo abajo, podía quedar fuera de la vista.
    - Pieza nueva: `appFilaDePestanas`, que deja a la vista la pestaña elegida. `idDeUrl` pasó a `shared/`, porque la usan el catálogo y el panel.

- [x] **T13: 📱💡 Una prenda: fotos, visibilidad y stock**
  - **Archivos:** `features/admin/prendas/editar/` (con `fotos` y `variantes`), y sus specs.
  - **Qué hacer:** orden: fotos, visibilidad, stock y datos; "Borrar prenda" al final, solo si está inactiva. Stock por color, con −, número y +. Guardado: 1,5 segundos después del último toque, con "Guardar", al salir de la pantalla y al pasar a otra app; al escribir, al salir del campo. Un toque durante el guardado se guarda después. 409 y "¿Fue una venta?" como hoy. `Confirmacion` para borrar la prenda, una foto, y un talle y color. Cubre CA-36 y CA-44 a CA-47.
  - **Diseño:** `P-prenda`, `P-prenda-completa`, `P-creada`.
  - **Cómo se prueba:** specs con reloj falso: cinco toques son un pedido; salir guarda; toque durante el guardado; 409; falla sin la pantalla abierta (aviso general); no baja de 0.
  - **Terminada cuando:** no se pierde ni se duplica ningún cambio de stock.
  - **Resultado (2026-12-23):** 352 tests de frontend, en verde. Revisado en Chrome a 320, 360 y 390 px, sin desborde ni objetivos chicos. Con una prenda de prueba y el backend de verdad: cinco toques, un solo guardado; tocar y salir a Ventas, y tocar y recargar, también guardan (después se borró).
    - **El stock se manda con `keepalive`:** el pedido llega aunque se cierre la página.
    - **De cada talle viaja un pedido por vez.** Lo que se toca mientras tanto sale después, con el stock recién guardado como "anterior": si no, el backend lo rechazaría como si hubiera sido una venta.
    - **"¿Fue una venta?" recuerda el número de antes de empezar a bajar**, aunque se baje en dos guardados.
    - **Al borrar la prenda no se manda el stock pendiente.**
    - "Agregar talle o color" pasó a su propio componente (`variantes/agregar/`). Pieza nueva: `app-contador` (− número +), que también usa la Nueva venta.
    - Los avisos del panel dicen "talle y color" en lugar de "variante". El mensaje del backend al activar ("al menos 1 variante") sigue igual.

- [x] **T14: 📱 Lista y detalle de ventas**
  - **Archivos:** `features/admin/ventas/lista/`, `features/admin/ventas/detalle/`, `features/admin/ventas/agrupar-por-dia.ts` (nuevo), `ventas-api.ts`, y sus specs.
  - **Qué hacer:** períodos como pestañas, total del período y ventas por día. Detalle con el total como título, fecha y medio de pago, fotos, y subtotal y precio por unidad cuando hacen falta. Anular con `Confirmacion`. Cubre CA-48 a CA-50.
  - **Diseño:** `P-ventas`, `P-detalle`.
  - **Cómo se prueba:** spec de `agruparPorDia` (hoy, ayer, otro año, día cortado por "Ver más") y los de las dos pantallas.
  - **Terminada cuando:** anular una venta actualiza la lista y el inicio, como hoy.
  - **Resultado (2026-12-23):** 358 tests de frontend, en verde (6 más). Revisado en Chrome a 320, 360 y 390 px, con ventas vigentes, anuladas y con descuento, y la hoja para anular: sin desborde ni objetivos chicos. No se anuló ninguna venta a mano: eso lo cubren los tests.
    - **"Subtotal" pasó a ser "Las prendas sumaban $ 53.000"**, debajo del medio de pago, y solo si el total es otro (CA-50).
    - **El medio de pago también se ve en una venta anulada.** El lienzo lo saca, pero sirve para saber cómo devolver la plata.
    - El precio por unidad aparece cuando hay más de una: "2 unidades de $ 18.000".

- [x] **T15: 📱 Nueva venta**
  - **Archivos:** `features/admin/ventas/nueva/`, y sus specs. **No se tocan** `venta-en-curso.ts` ni `venta-pendiente.ts`.
  - **Qué hacer:** el buscador a pantalla completa con `?agregar=1`: el Atrás lo cierra y vuelve a la venta. Líneas con foto, − y +. "Confirmar venta por $ …" en `app-accion-fija`. Se mantienen los avisos, la venta recuperada, "Volver a confirmar" y "Descartar" (con `Confirmacion`). Cubre CA-35 (venta), CA-51 y CA-52.
  - **Diseño:** `P-venta`, `P-agregar`.
  - **Cómo se prueba:** todos los specs de la 005 siguen comprobando lo mismo, más: Atrás con el buscador abierto, recargar con `?agregar=1` y la venta bloqueada, que no deja abrir el buscador.
  - **Terminada cuando:** se registra una venta de dos prendas a 360 px, y otra cortando la conexión al confirmar.
  - **Resultado (2026-12-23):** 364 tests de frontend, en verde (6 más). En Chrome, a 360 px y con el backend de verdad: una venta de dos prendas, y otra cortando la conexión al confirmar, recargando y volviendo a confirmar, que se registró una sola vez. Las dos quedaron anuladas en la base local (11 y 12) y el stock volvió. Sin desborde ni objetivos chicos a 320, 360 y 390 px.
    - **El buscador es un componente propio** (`nueva/buscador/`) y arranca con todas las prendas, como en el lienzo: se puede elegir sin escribir.
    - **El encabezado cambia mientras el buscador está abierto** ("Agregar prenda", y la flecha vuelve a la venta), con el servicio nuevo `EncabezadoPropio`. Volver usa el historial, así no quedan pasos de más.
    - **Un doble toque en un talle agrega una sola unidad:** sin cuidarlo, sumaba dos y salía también de la venta.
    - **Al agregar, un aviso dice qué se agregó.** Las prendas nuevas van al final (así lo hace `venta-en-curso.ts`, que no se toca) y pueden quedar fuera de la vista. En el lienzo van primero.
    - **La foto viaja con la línea**, así también se ve en una venta recuperada.
    - Total, medio de pago y fecha aparecen recién con la primera prenda, como en el lienzo.
    - Piezas nuevas: `app-pesos` (la caja con el "$") y `agruparPorColor`, que usan la venta y la prenda.

- [x] **T16: 📱 Listas**
  - **Archivos:** `app.routes.ts`, `features/admin/listas/` (se borra la pantalla del menú), y sus specs.
  - **Qué hacer:** `/admin/listas` redirige a `/admin/listas/categorias`; pestañas como links; borrar con `Confirmacion`, y en uso, el aviso con la cantidad. "Listas" queda activa en la barra en las tres. Cubre CA-36, CA-53 y CA-54.
  - **Diseño:** `P-listas`.
  - **Cómo se prueba:** specs de las pestañas, la redirección, y borrar en uso y sin usar. `grep -rn "window.confirm" frontend/src` no devuelve nada fuera de los tests.
  - **Terminada cuando:** las tres listas andan y no queda ningún `window.confirm`.
  - **Resultado (2026-12-23):** 367 tests de frontend, en verde (3 más), y el build compila. Revisado en Chrome a 320, 360 y 390 px, en las tres pestañas, con el Atrás y creando y borrando una categoría de prueba. Sin desborde ni objetivos chicos. No queda ningún `window.confirm` en el código.
    - **Si está en uso, el aviso sale de la cantidad que ya se ve en la fila** y no se manda nada al backend. Si empezó a usarse mientras tanto, se muestra el mensaje del backend, que está escrito distinto ("tiene 1 prenda").
    - Subir, bajar, editar y borrar son íconos en la misma fila, como en el lienzo.
    - Pieza nueva: `appMuestra` (el selector de color), que también usa la pantalla de la prenda.

## Etapa 7: Cierre

- [x] **T17: Prueba completa, revisión y documentación**
  - **Qué hacer:**
    1. Poner la **foto definitiva de la portada**, confirmada por la dueña. **Postergada por el usuario el 2026-12-23: se carga después.**
    2. Recorrer los 58 criterios de la spec, a 320, 360, 390, 1024 y 1440 px, y anotar el resultado.
    3. Probar en un celular de verdad: el teclado de "Buscar", las hojas, el stock y WhatsApp.
    4. Lighthouse mobile con el build de producción: 90 o más en Performance y Accessibility. Resuelve el pendiente de la 003.
    5. Terminar la prueba a 360 px que quedó pendiente de la identidad visual: Tab y "Slow 4G".
    6. `/code-review` de la feature completa y corregir los hallazgos. Ofrecerle al usuario que Antigravity la mire también, porque la implementó Claude Code.
    7. Actualizar `frontend/AGENTS.md` (piezas nuevas, Gloock y marcos), con permiso del usuario; `specs/constitution.md` si cambió una regla; `MEMORY.md`, `specs/roadmap.md`, esta lista y la memoria de Claude Code.
  - **Cómo se prueba:** `./mvnw verify`, `npm test` y `npm run build`.
  - **Terminada cuando:** todo está en verde, documentado y listo para el PR a `develop`.
  - **Resultado (2026-12-23).** 299 tests de backend y 401 de frontend, y el build, en verde.
    - [x] **Pantallas** (paso 2): todas a 320, 360, 390, 1024 y 1440 px, sin scroll horizontal, textos cortados ni objetivos de menos de 44 px.
    - [x] **Comportamiento** (paso 2): unos 40 casos en Chrome, con el build de producción: links viejos, volver con su scroll, hojas, errores y reintentos, stock y "Nueva venta". Los criterios que dependen de la vista (CA-1 a CA-5) se terminan de mirar con fotos reales.
    - [x] **Lighthouse** (paso 4): inicio 100, catálogo 96 y prenda 98 en Performance; 100 en Accessibility en las tres. Hay que repetir el del inicio con la foto definitiva de la portada, que va a pesar más.
    - [x] **Tab y red lenta** (paso 5): el texto aparece con la fuente de respaldo antes que Gloock y Bodoni. Con Tab, varios elementos quedaban detrás de la barra de abajo (los − y + del stock, por ejemplo): corregido con `scroll-padding` en `styles.css`.
    - [x] **`impeccable detect`** en el catálogo: solo marca el fondo crema y la cursiva de Bodoni, que son del diseño aprobado.
    - [x] **`/code-review`** (paso 6), 3 hallazgos importantes, corregidos y con tests:
      1. Si el stock de un talle daba conflicto por una venta, el número sin guardar de otro talle podía pisar esa venta. Ahora viaja con el stock que se veía, y el backend lo rechaza.
      2. Al bajar el stock y volver enseguida a Prendas, la lista podía quedar con el número viejo. Ahora se actualiza cuando termina el guardado.
      3. Tocar otra pantalla justo después de escribir en un buscador podía no hacer nada, en el panel y en el catálogo. Ahora la búsqueda espera (`shared/esperar-navegacion.ts`).
    - [x] **`frontend/AGENTS.md`** (paso 7), con permiso del usuario: piezas nuevas, letras y marcos.
    - [x] **La prueba manual del usuario** (paso 3), en un iPhone 13 y en la compu: los 6 bloques de abajo, con sus fallas corregidas y vueltas a probar. No se probó en un Android de verdad.
    - [x] **La revisión del código, por Antigravity y por Claude Code** (la pidió el usuario), en `revision.md`: 13 hallazgos, ninguno grave. El usuario aprobó corregir 8 y descartar 5. Los 8 están corregidos, con 13 tests nuevos.
    - [ ] **Pendiente:** volver a probar "Buscar" desde el inicio en el iPhone, porque cambió el código del campo provisorio. El PR se mergeó antes, y el usuario lo prueba otro día. Probado en Chrome y con tests. Es lo primero de la próxima sesión (roadmap).
    - [x] Abrir el PR: [PR #18](https://github.com/martinnzx/blest-clothes/pull/18) a `develop`, abierto el 2026-12-23 y mergeado por el usuario ese mismo día. El CI quedó en verde en el PR y en `develop`.
    - [ ] **Pendiente, antes del deploy:** la foto de la portada (paso 1), y repetir con ella el Lighthouse del inicio. La carga el usuario; está en los pendientes del roadmap.

### Guía de la prueba manual (T17, paso 3)
**Cómo se hace:** Claude Code guía al usuario por el chat, **un bloque por vez**: le dice qué tocar y qué tiene que ver, espera su respuesta, anota el resultado acá y recién entonces pasa al siguiente. Lo que no le guste del diseño también se anota. Los arreglos se hacen al final de cada bloque.

**Preparar:**
1. Docker (`docker compose up -d`) y el backend (`cd backend && ./mvnw spring-boot:run`).
2. El frontend abierto a la red: `cd frontend && npm start -- --host 0.0.0.0`. Si ya hay un `npm start` en el 4200, hay que cerrarlo antes: ese solo atiende a la compu.
3. En el celular, con el mismo Wi-Fi: `http://<IP de la compu>:4200` (el 2026-12-23 era 192.168.18.8; se ve con `ipconfig`). El login está en el roadmap.

- [x] **Bloque 1, el panel a primera vista** (lo que el usuario todavía no vio): entrar por el login y recorrer Inicio, Prendas, una prenda, Ventas, una venta y Listas. ¿Qué le parece, y qué cambiaría?
  - **Resultado (2026-12-23), en el celular del usuario:** anda bien. Dos fallas, corregidas (381 tests de frontend, en verde) y vueltas a probar por el usuario en el celular:
    1. **La flecha para volver perdía la categoría elegida en Prendas**, aunque el Atrás del navegador la conservaba. Ahora, si se entró desde la lista, la flecha es ese mismo Atrás (`appVolverA`, en `admin/layout/volver-a-lista.ts`). Vale también para "Volver a Prendas", al crear o borrar una prenda, y para el período de Ventas. Probado en Chrome, también recargando la prenda.
    2. **Con el teclado abierto, al deslizar, la barra negra flotaba con un espacio blanco abajo.** Ahora la barra y el botón fijo se esconden mientras el teclado está abierto (`shared/ui/teclado.ts`), en el panel y en el catálogo. Probado con un teclado simulado en Chrome y con el de verdad en el celular.
  - **La portada queda solo con "Noches de encaje"** (pedido del usuario): se sacó "Ver vestidos". Toda la foto se sigue pudiendo tocar y lleva a Vestidos, o al catálogo si esa categoría no está. Cambia CA-8 y RN-1.
  - **Dudas del usuario, ya decididas (2026-12-23):** "Salir" y la flecha para volver se quedan, y la sesión sigue durando 8 horas.
- [x] **Bloque 2, prendas y stock** (2026-12-23, en el celular del usuario: todo bien, sin hallazgos)**:**
  - crear una prenda, con una foto sacada con el celular, y activarla;
  - tocar + tres veces: el número cambia en el acto y se guarda una sola vez;
  - tocar − y volver enseguida a Prendas: la lista termina con el número nuevo;
  - tocar + y bloquear el celular: al volver, quedó guardado;
  - con la prenda abierta en el celular, vender una unidad desde la compu y después cambiar ese stock en el celular: avisa que cambió y muestra el actual;
  - escribir un número en el stock: el teclado es numérico y no tapa el campo.
- [x] **Bloque 3, ventas** (2026-12-23, en el celular del usuario: todo bien, sin hallazgos; anular lo hizo después)**:** registrar una venta de dos prendas con un descuento; abrir "Agregar prenda" y volver con el Atrás del celular sin perder lo cargado; ver el detalle y anularla. El stock vuelve.
- [x] **Bloque 4, hojas** (2026-12-23, en un iPhone 13: "Salir", borrar un color y "Filtrar", bien. Una falla, corregida y vuelta a probar en el iPhone: el Atrás con una hoja abierta la cerraba y además cambiaba de pantalla. Ahora cierra solo la hoja, `shared/ui/atras-cierra-hoja.ts`. 385 tests de frontend, en verde)**:** "Salir", borrar un color sin usar y "Filtrar" en el catálogo. Suben bien, la pantalla de atrás no se mueve, y se cierran tocando afuera y con el Atrás o "Volver", sin hacer nada.
- [x] **Bloque 5, el catálogo como clienta** (2026-12-23, en un iPhone 13: todo bien, salvo que "Buscar" desde el inicio no abría el teclado. Corregido con un campo provisorio que toma el foco en el mismo toque, `catalogo/buscador.ts`; vuelto a probar en el iPhone. 388 tests de frontend, en verde)**:** inicio, categoría, prenda y volver al mismo lugar; "Buscar" desde el inicio abre el teclado (en iPhone puede enfocar sin abrirlo: anotarlo); deslizar las fotos; WhatsApp desde la barra y desde una prenda, con el talle y el color en el mensaje.
- [x] **Bloque 6, en la compu** (2026-12-23: todo bien, sin hallazgos)**:** el catálogo a pantalla completa, los filtros de la izquierda, los botones de las fotos, y el recorrido con Tab.

**Limpieza:** el usuario prefirió no hacerla. En la base local quedan la prenda "Prueba cel", activa, y algunas ventas de prueba sin anular.

# Tasks 003: Catálogo público con filtros

**Estado:** ✅ aprobada (2026-12-18) · **Plan:** [`plan.md`](plan.md) · Se hace **una tarea por vez**: se le pregunta al usuario qué conceptos nuevos de la tarea no conoce, se explican en el chat cuando él da el sí, se implementa, el usuario la revisa, se corren los tests y se tilda.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

## Backend

- [x] **T01: DTOs públicos y detalle.** Paquete `com.blest.catalogo.publico`: `PrendaPublicaDetalle`, `VariantePublica` y `PrendaPublicaTarjeta`; `CatalogoService.detalle(id)` con `POCAS_UNIDADES = 2` (calcula `disponible`, `pocasUnidades` y `sinStock`); `CatalogoController` con `GET /api/public/prendas/{id}`, que da 404 si la prenda no existe o está inactiva. 🧪 Unitario de los cálculos (0, 1, 2 y 3 unidades) + integración sin token: detalle de una activa, 404 de una inactiva, y el JSON crudo no trae `stock` (CA-14, CA-17 a CA-21, CA-25, RN-2, RN-4).
- [x] **T02: Listado público con filtros.** 💡 `CatalogoSpecs.activas()` y `conStockEn(talleIds, colorIds)` con `EXISTS`; `nombreContiene` y `deCategoria` de `PrendaSpecs` pasan a ser `public`; `GET /api/public/prendas?q&categoriaId&talleId*&colorId*&page`, de a 12 con `size` ignorado, y las tarjetas con las 3 consultas de la 002. 🧪 Integración: solo activas, talle y color en la misma variante ("M negro (0)" y "L negro (2)" no sale con M + negro), varios talles con "o", búsqueda sin tildes, páginas de 12 y sin `stock` en el JSON (CA-1, CA-3, CA-7 a CA-10, RN-1, RN-5 a RN-7).
- [x] **T03: Orden con las prendas sin stock al final.** 💡 El enum `Orden` (`nuevas`, `precio-asc`, `precio-desc`) con su conversor; `CatalogoSpecs.ordenar(orden)` con el `CASE` sobre el `EXISTS` y el `id` como desempate, sin orden en la consulta del total. Un `orden` inválido → 400. 🧪 Unitario del conversor + integración: las prendas sin stock van al final en los 3 órdenes y la paginación no repite ni saltea prendas (CA-4, CA-12, CA-13, RN-3).
- [x] **T04: Filtros disponibles.** `GET /api/public/filtros`: las categorías con alguna prenda activa, y los talles (en su orden) y colores que tiene alguna variante con stock de una prenda activa. Una consulta JPQL por lista. 🧪 Integración: no salen las categorías sin prendas activas, ni los talles o colores que solo tienen variantes sin stock (CA-6, CA-7).
  - **Resultado del backend (2026-12-18):** las 4 tareas tienen su commit y pasan los 218 tests. En la T02 se actualizó `SeguridadIntegrationTest`: esperaba 404 en `/api/public/prendas` porque el endpoint no existía, y ahora espera 200. En la T03 cambió un test de la T02: la prenda sin stock más nueva ahora va al final (RN-3).

## Frontend

- [x] **T05: Rutas, layout público y API.** `features/catalogo/layout/` con `app-logo`; las rutas lazy `''`, `prendas/:id` y `**` en `app.routes.ts`; `catalogo-api.ts`; el import de Bodoni en cursiva en `styles.css`. 🧪 `catalogo-api`: las URLs y los parámetros repetidos. 📱
- [x] **T06: Grilla, tarjeta y "Ver más".** `grilla/` y `grilla/tarjeta/`: 2 columnas en el celular, miniatura con `loading="lazy"`, `width`, `height` y `alt`, la etiqueta "Sin stock", "Ver más", tarjetas grises mientras carga y el error con "Reintentar". 🧪 📱 (CA-1 a CA-5, CA-26, CA-27).
- [x] **T07: Filtros, búsqueda y orden en la URL.** 💡 Los query params como fuente de verdad (`toSignal` de `queryParamMap`, `queryParamsHandling: 'merge'` y `replaceUrl`): los chips de categoría que se deslizan, el buscador con espera de 300 ms, el selector de orden, el contador de filtros, "Limpiar filtros" y el estado vacío. 🧪 📱 Lee los filtros de la URL y los escribe al cambiar (CA-6, CA-9 a CA-13, CA-24).
- [x] **T08: Panel de filtros.** 💡 `grilla/filtros/` con `<dialog>` y `showModal()` pegado abajo: los chips de talle y los círculos de color (borde y tilde al elegir), "Aplicar" y "Limpiar". 🧪 📱 (CA-7, CA-8, CA-22).
- [ ] **T09: Detalle de la prenda.** 💡 `detalle/`: las fotos con `scroll-snap` y puntitos (`IntersectionObserver`), los datos, el estado "Esta prenda ya no está disponible" (404) y el lugar reservado para el botón de la 004. 🧪 📱 (CA-14, CA-16, CA-23, CA-25 a CA-27).
- [ ] **T10: Elegir talle y color.** `detalle/variantes.ts` con las funciones puras: qué talles y colores se pueden elegir según lo elegido, y si queda poco. Su uso en el detalle: tachados que no se pueden elegir, "Última unidad" o "Últimas unidades", y la prenda sin stock. 🧪 Unitario de `variantes.ts` + componente. 📱 (CA-17 a CA-22).
- [ ] **T11: Volver del detalle sin perder la grilla.** 💡 `catalogo-estado.ts` (la clave de los filtros, las prendas cargadas y la página) y `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })` en `app.config.ts`. 🧪 Al volver con la misma clave, no se pide de nuevo. 📱 (CA-15).

## Cierre

- [ ] **T12: Prueba manual completa y Lighthouse (DoD).** 💡 A 360 px con DevTools: grilla, filtros, búsqueda, orden, "Ver más", detalle, volver, y abrir una URL compartida en otra pestaña. Lighthouse mobile ≥ 90 en Performance y Accessibility (RN-8). De paso, la prueba pendiente de la identidad visual: sin scroll horizontal, foco visible y fuentes con "Slow 4G". Se anota el resultado acá.
- [ ] **T13: Revisión y documentación.** `/code-review` y resolver los hallazgos. Revisar que `MEMORY.md`, el roadmap, la constitution y los `CLAUDE.md` estén al día. PR a `develop` con el CI en verde.

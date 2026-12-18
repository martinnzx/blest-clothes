# Plan 003: Catálogo público con filtros

**Estado:** ✅ aprobado (2026-12-18) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/003-catalogo-publico`

## Resumen en criollo
La clienta entra a `/` desde un link de Instagram y ve directamente la grilla de prendas, en 2 columnas. Puede:
- tocar un chip de categoría;
- abrir "Filtros" (un panel que sube desde abajo) para elegir talles y colores;
- buscar por nombre;
- ordenar;
- tocar "Ver más".

Todo eso queda escrito en la URL, así que se puede compartir. Al tocar una tarjeta va a `/prendas/:id`, con las fotos deslizables y los talles y colores (los que no tienen stock, tachados). Al volver, encuentra la grilla como la dejó.

El backend suma un paquete de **solo lectura**, `com.blest.catalogo.publico`, con 3 endpoints bajo `/api/public/**`, que ya está abierto sin token desde la 001. No hay migraciones nuevas: se lee lo que cargó la 002.

```
Celular de la clienta                          Backend (com.blest.catalogo.publico)
─────────────────────                          ─────────────────────────────────────
/ ─────── GET /api/public/filtros ───────────────▶ categorías, talles y colores en uso
  └────── GET /api/public/prendas?q&categoriaId ─▶ CatalogoService → PaginaResponse (12)
              &talleId&colorId&orden&page           Specifications + "sin stock al final"
/prendas/7 ─ GET /api/public/prendas/7 ──────────▶ detalle sin el número de stock (404 si inactiva)
<img src="/api/public/fotos/<uuid>-min.jpg">  ◀── igual que en la 002 (caché de 1 año)
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| Separación del admin | Paquete `com.blest.catalogo.publico` con su controller, service y DTOs propios. Reusa las entidades y `PrendaRepository` de la 002 | Lo público y lo del admin muestran datos distintos (RN-2). Con DTOs propios es imposible que el stock se filtre por accidente al tocar un DTO del admin. |
| No exponer el stock | Los DTOs públicos no tienen el campo `stock`. Cada variante lleva `disponible` (stock > 0) y `aviso` (`ULTIMA_UNIDAD` con 1, `ULTIMAS_UNIDADES` hasta `POCAS_UNIDADES`, que vale 2, o `null`; cambió del booleano pocasUnidades al implementar, ver MEMORY.md). La tarjeta lleva `sinStock` | Cumple RN-2 y RN-4. Un test de integración revisa el JSON crudo y falla si aparece "stock". |
| Filtros | Se reusan `nombreContiene` y `deCategoria` de `PrendaSpecs`, siempre con `activa = true` (RN-1). Para talle y color, una Specification nueva con un **subquery `EXISTS`**: "existe una variante de esta prenda con stock > 0, con el talle en la lista elegida y el color en la lista elegida" | Con talle y color juntos, los dos tienen que estar en la **misma** variante (CA-8). Un `JOIN` a variantes duplicaría prendas. El `EXISTS` no, y deja paginar en la base. |
| Varios talles o colores | `?talleId=1&talleId=3` llega como `List<Long>`. Dentro de un mismo filtro se combinan con "o" (M **o** L) y entre filtros con "y" | Es lo que espera una clienta: "M o L, en negro". |
| Orden con "sin stock al final" | La Specification de orden agrega `ORDER BY` con un `CASE WHEN EXISTS(variante con stock) THEN 0 ELSE 1 END` primero, y después el criterio elegido. El `Pageable` va **sin** `Sort` y en la consulta del total (`count`) no se agrega orden | Spring Data no sabe ordenar por una expresión, solo por campos. Desde la Specification sí se puede (`query.orderBy(...)`), y así RN-3 vale en cualquier orden. |
| Criterios de orden | `orden=nuevas` (por defecto): `creadoEn` desc. `precio-asc` y `precio-desc`. Siempre con `id` como desempate. Un valor desconocido → 400 | Un `enum` en lugar del `sort` libre de Spring: no hay que validar campos y el desempate evita que una prenda salte de página. |
| Tarjetas sin N+1 | Las mismas 3 consultas de la 002: la página, `sumarStock` (de ahí sale `sinStock`) y `buscarPortadas` | Ya están probadas. Siempre son 3 consultas. |
| Tamaño de página | Fijo en 12 en el backend: se ignora `size` | RN-7. Nadie puede pedir 1.000 prendas de una vez a un endpoint sin login. |
| Detalle | `findDetalleById` de la 002 y, si la prenda no está activa, la misma `RecursoNoEncontradoException` → 404 | CA-25: un link viejo se ve igual que uno que no existe, y no revela que la prenda existe inactiva. |
| Filtros disponibles | `GET /api/public/filtros` devuelve las categorías con al menos una prenda activa, y los talles y colores que tiene alguna variante con stock de una prenda activa. Los talles salen en su orden | CA-6 y RN-5: no se ofrecen opciones que no devuelven nada. Es una sola llamada para los chips y el panel. |
| Estado de la grilla | Los **query params** son la fuente de verdad: `?q&categoriaId&talleId&colorId&orden`. La pantalla los lee como signal (`toSignal` de `queryParamMap`) y, al cambiar un filtro, hace `router.navigate([], { queryParams, queryParamsHandling: 'merge' })` con `replaceUrl` | CA-24: lo que se ve es lo que dice la URL, así que compartirla reproduce la misma vista. `replaceUrl` evita que cada toque de chip sea un paso del botón Atrás. |
| Ids en la URL | `categoriaId=3`, no `categoria=tops` | Si la dueña renombra una categoría, los links viejos siguen andando. Las URLs con nombres van al backlog junto con los slugs (la spec lo deja afuera). El ejemplo del CA-24 se toma como ilustrativo. |
| Volver del detalle (CA-15) | Un servicio `CatalogoEstado` (`providedIn: 'root'`) guarda la clave de los filtros, las prendas cargadas y la página. Si al volver la clave es la misma, no se vuelve a pedir nada. Se suma `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })` a `provideRouter` | Recarga cero y la posición del scroll se mantiene. Sin el servicio, "Ver más" se perdería y volvería a la primera página. |
| Panel de filtros | `<dialog>` nativo abierto con `showModal()`, pegado abajo con CSS | Trae gratis el foco atrapado, el Escape y el fondo oscuro, sin librería. |
| Fotos del detalle | Una fila horizontal con CSS `scroll-snap` y puntitos que indican la foto actual (`IntersectionObserver`) | Se desliza con el dedo de forma nativa, sin librería de carrusel. |
| Layout público | `features/catalogo/layout/`: header con `app-logo` y `<router-outlet>`. Es otro padre de rutas, como el del admin | Las pantallas públicas comparten el encabezado, y el admin no se mezcla. |
| Tipografía | Importar `@fontsource-variable/bodoni-moda/opsz-italic.css` en `styles.css` | El título en cursiva del lienzo. Ya está la dependencia: no suma ninguna. |
| Dependencias nuevas | **Ninguna**, ni en el backend ni en el frontend | — |

## Backend
### Piezas (`com.blest.catalogo.publico`)
| Pieza | Qué hace |
|---|---|
| `CatalogoController` | `GET /api/public/prendas`, `GET /api/public/prendas/{id}` y `GET /api/public/filtros`. Solo `GET`. |
| `CatalogoService` | Arma los filtros y el orden, convierte a los DTOs públicos y calcula `disponible`, `aviso` y `sinStock`. Tiene la constante `POCAS_UNIDADES = 2`. `@Transactional(readOnly = true)`. |
| `CatalogoSpecs` | `activas()`, `conStockEn(talleIds, colorIds)` y `ordenar(Orden)`, que es la del `CASE` sobre el `EXISTS`. Usa `nombreContiene` y `deCategoria` de `PrendaSpecs`, que pasan a ser `public`. |
| `Orden` | Un enum `NUEVAS`, `PRECIO_ASC`, `PRECIO_DESC`, con un conversor de `nuevas`, `precio-asc` y `precio-desc`. |
| DTOs | `PrendaPublicaTarjeta(id, nombre, precio, portadaUrl, sinStock)`; `PrendaPublicaDetalle(id, nombre, descripcion, categoria, precio, fotos[], variantes[], sinStock)`; `VariantePublica(talleId, talle, talleOrden, colorId, color, muestra, disponible, aviso)`; `FiltrosPublicos(categorias[], talles[], colores[])`. |
| Consultas nuevas | En los repositorios de categorías, talles y colores: las que están en uso por prendas activas (para `FiltrosPublicos`), una consulta JPQL cada una. |

### Endpoints
| Método y ruta | Respuesta |
|---|---|
| `GET /api/public/prendas?q&categoriaId&talleId*&colorId*&orden&page` | 200 `PaginaResponse<PrendaPublicaTarjeta>` de 12. Un `orden` inválido → 400 `ProblemDetail`. |
| `GET /api/public/prendas/{id}` | 200 `PrendaPublicaDetalle`, o 404 si no existe o está inactiva. |
| `GET /api/public/filtros` | 200 `FiltrosPublicos`. |

### Configuración
Nada nuevo: `SecurityConfig` ya permite `/api/public/**` y el CORS de desarrollo ya cubre `/api/**`. No hay migraciones.

## Frontend
| Pieza | Qué hace |
|---|---|
| `features/catalogo/catalogo-api.ts` | Las 3 URLs y los parámetros (listas repetidas para `talleId` y `colorId`). |
| `features/catalogo/catalogo-estado.ts` | Guarda la clave de los filtros, las prendas cargadas y la página, para volver del detalle sin recargar (CA-15). |
| `features/catalogo/layout/` | Header con `app-logo` y `<router-outlet>`. |
| `features/catalogo/grilla/` | Chips de categoría que se deslizan, buscador (espera de 300 ms, como en el admin), selector de orden, botón "Filtros (n)", grilla `grid-cols-2`, "Ver más", tarjetas grises mientras carga, vacío con "Limpiar filtros" y error con "Reintentar". |
| `features/catalogo/grilla/filtros/` | El `<dialog>` con los chips de talle y los círculos de color, y los botones "Aplicar" y "Limpiar". |
| `features/catalogo/grilla/tarjeta/` | Portada (miniatura con `loading="lazy"`, `width`, `height` y `alt`), nombre, precio y la etiqueta "Sin stock". |
| `features/catalogo/detalle/` | Las fotos con `scroll-snap` y puntitos, los datos, los círculos de color y los chips de talle, que se tachan según la otra elección (CA-19). El aviso "Última unidad" o "Últimas unidades", el estado "no disponible" (CA-25) y el lugar reservado para el botón de la 004. |
| `features/catalogo/detalle/variantes.ts` | Funciones puras: qué talles y qué colores se pueden elegir según lo elegido, y si queda poco. Se prueban sin el componente. |
| `app.routes.ts` | Después de `admin`: un padre `''` con el layout público y las hijas `''` (la grilla), `prendas/:id` (el detalle) y `**` → `''`. Todas lazy, con su `title`. |
| `app.config.ts` | `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })`. |
| `styles.css` | El import de Bodoni en cursiva. |

Precio con el pipe de moneda en pesos y sin decimales, como en el admin. Los colores elegidos llevan borde y tilde, no solo color (CA-22). Los chips usan `appChip` y los botones `appBoton`.

## Tests
**Backend**
- **Unitarios:** `CatalogoService` calcula `disponible`, `aviso` (0, 1, 2 y 3 unidades) y `sinStock`. `Orden` convierte los textos y rechaza uno desconocido.
- **Integración con MockMvc y Testcontainers** (`CatalogoIntegrationTest`), sin token:
  - solo salen las activas (RN-1);
  - el JSON nunca trae `stock` (RN-2), ni en la tarjeta ni en el detalle;
  - las prendas sin stock van al final en los 3 órdenes (RN-3);
  - talle y color en la misma variante: una prenda con "M negro (0)" y "L negro (2)" no sale filtrando M + negro (RN-5);
  - varios talles combinados con "o";
  - búsqueda sin tildes;
  - páginas de 12, con `size` ignorado;
  - el detalle de una prenda inactiva da 404;
  - `filtros` no trae categorías sin prendas activas;
  - un `orden` inválido da 400.

**Frontend**
- `catalogo-api`: URLs y parámetros repetidos.
- `variantes.ts`: el tachado cruzado de talle y color, y las pocas unidades.
- La grilla:
  - lee los filtros de la URL y los escribe al cambiar;
  - "Ver más";
  - el estado vacío con "Limpiar filtros";
  - el error con "Reintentar".
- El detalle: el talle tachado no se puede elegir, la prenda sin stock y el 404 muestra "ya no está disponible".
- `CatalogoEstado`: al volver con la misma clave, no se pide de nuevo.

**Manual (DoD):**
- el recorrido completo a 360 px con DevTools: grilla, filtros, búsqueda, orden, "Ver más", detalle, volver y abrir una URL compartida;
- Lighthouse mobile ≥ 90 en Performance y Accessibility (RN-8);
- de paso, la prueba pendiente de la identidad visual (sin scroll horizontal, foco visible, fuentes con "Slow 4G").

## Conceptos nuevos que no cubren los apuntes anteriores
Se explican en el chat antes de cada tarea, preguntando primero cuáles no conoce.
1. **Subqueries `EXISTS` y `ORDER BY` con expresiones en la Criteria API** (dentro de una Specification).
2. **Query params como estado** en Angular (`ActivatedRoute.queryParamMap`, `toSignal`, `queryParamsHandling`, `replaceUrl`).
3. **Restaurar el scroll y guardar estado entre rutas** (`withInMemoryScrolling` y un servicio `root`).
4. **`<dialog>` nativo** (`showModal`, `::backdrop`, foco atrapado).
5. **CSS `scroll-snap` e `IntersectionObserver`** para el carrusel de fotos.
6. **Lighthouse**: cómo correrlo en modo mobile y leer el informe.

## CA → dónde se cumple
| CA | Dónde | Test |
|---|---|---|
| 1-3 grilla, 2 columnas y "Ver más" | `grilla/`, `GET /prendas` de a 12 | integración (tamaño), componente, manual |
| 4 sin stock al final | `CatalogoSpecs.ordenar`, `tarjeta/` | integración (3 órdenes) |
| 5 fotos livianas | `tarjeta/` | manual + Lighthouse |
| 6 chips de categoría | `GET /filtros`, `grilla/` | integración, componente |
| 7-8 talle y color con stock | `filtros/`, `CatalogoSpecs.conStockEn` | integración (misma variante), componente |
| 9 búsqueda | `PrendaSpecs.nombreContiene` | integración (sin tildes) |
| 10-11 combinar, limpiar, vacío | `grilla/` | componente |
| 12-13 orden | `Orden`, `CatalogoSpecs.ordenar` | unitario + integración |
| 14 detalle | `detalle/`, `GET /prendas/{id}` | integración, componente |
| 15 volver igual | `CatalogoEstado`, `withInMemoryScrolling` | test del servicio, manual |
| 16 lugar de WhatsApp | `detalle/` | manual |
| 17-21 talles, colores, tachados, pocas unidades | `variantes.ts`, `detalle/`, `CatalogoService` | unitario (front y back), componente |
| 22 accesibilidad | `appChip`, círculos con borde y tilde | manual + Lighthouse |
| 23-24 links compartibles | rutas y query params | componente, manual |
| 25 prenda no disponible | 404 + estado en `detalle/` | integración, componente |
| 26-27 error y carga | `grilla/`, `detalle/` | componente |

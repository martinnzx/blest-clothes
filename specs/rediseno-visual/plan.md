# Plan: Rediseño visual

**Estado:** ✅ aprobado (2026-12-22) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/rediseno-visual` · **Implementa:** Claude Code

## Resumen en criollo
Primero se arman las piezas comunes (letra del logo, íconos, pestañas y hojas). Después se cambia el marco de la app: el encabezado y la barra dejan de ser uno para todos, y pasan a ser uno del catálogo y otro del panel. Con eso listo, se rehace pantalla por pantalla, empezando por lo que ven las clientas.

El backend cambia poco: un pedido nuevo para el inicio del catálogo, la foto en el detalle de una venta y un tamaño de foto intermedio. **No hay migraciones.**

```
/                 Inicio     ── GET /api/public/inicio ──▶ categorías con foto + 5 recién llegadas
/prendas          Catálogo   ── lo de hoy (filtros, búsqueda y orden en la URL)
/prendas/:id      Prenda     ── lo de hoy
/?categoriaId=3   link viejo ── redirige a /prendas?categoriaId=3
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| Datos del inicio (CA-9 a CA-13) | **Un solo pedido**, `GET /api/public/inicio` | Igual que el dashboard: un solo estado de carga y un solo "Reintentar". |
| 💡 Foto de cada categoría (RN-3) | Una consulta nativa con `DISTINCT ON` de Postgres | Es "la primera fila de cada grupo": la prenda que gana en cada categoría. En JPQL harían falta varias consultas o traer todas las prendas a Java. |
| Portada (RN-1) | `features/catalogo/portada.ts` con los textos, la imagen y el nombre de la categoría. El inicio devuelve **todas** las categorías con prendas activas, ordenadas; la pantalla muestra las cuatro primeras y busca ahí la de la portada | La portada puede apuntar a una categoría que no está entre las cuatro, y así no hace falta otro pedido. |
| Tamaño de las fotos (CA-5) | Se suma una **mediana de 800 px** (`<clave>-med.jpg`) para la grilla, las categorías y las recién llegadas. La miniatura de 400 px queda para el panel | Agrandar la miniatura haría más pesadas las listas del panel sin necesidad. |
| Fotos ya subidas | **No se escribe código para convertirlas.** En la base local se copia la foto grande como mediana, una sola vez | Todavía no hay producción: solo existen fotos de prueba en esta máquina. |
| 💡 Hojas (CA-55) | Un componente `app-hoja` sobre el `<dialog>` nativo, como el panel de filtros de la 003 | `showModal()` ya trae el foco encerrado, Escape y devolver el foco al cerrar. Sin librerías. |
| 💡 Confirmaciones (CA-34, CA-36) | Un servicio, `Confirmacion.preguntar(...)`, que devuelve una promesa con sí o no, y una sola hoja en el marco del panel | Reemplaza a cada `window.confirm` casi línea por línea. Si se cambia de pantalla con la hoja abierta, responde "no". |
| Barra y encabezado | Salen de `app.html`. Cada marco (`catalogo/layout` y `admin/layout`) pone los suyos, con un componente común `app-barra` | El catálogo y el panel ya no comparten encabezado, y el login no lleva ninguno. |
| Botón que reemplaza a la barra (CA-25, CA-35) | `app-accion-fija`: la pantalla lo dibuja, y mientras existe, el marco **saca** la barra | Taparla no alcanza: con el teclado o un lector de pantalla se llegaría a botones que no se ven. |
| Íconos | Un componente `app-icono` con los pocos SVG del lienzo | Son unos 15. Una librería de íconos sería una dependencia más. |
| 💡 Links viejos (CA-20, CA-21) | Un guard en `/`: si la URL trae algún filtro conocido (`q`, `categoriaId`, `talleId`, `colorId`, `orden`), redirige a `/prendas` con todo | Mira solo los parámetros conocidos, así `fbclid` abre el inicio. |
| Volver desde una prenda (CA-27) | `CatalogoEstado` guarda también los datos del inicio: al volver se muestran al instante y se actualizan por atrás | Sin eso, la página arranca vacía y el navegador no puede devolver el scroll. |
| Filtros en computadora (CA-30) | Los talles y colores pasan a un componente que usan la hoja y la columna de la izquierda. La columna aplica al instante; la hoja, con "Ver prendas" | Las mismas opciones, sin duplicar código. |
| 💡 Guardar el stock (CA-46) | Con − y +, se guarda solo **1,5 segundos después del último toque**, y también al tocar "Guardar", salir de la pantalla o pasar a otra app. Al escribir, se guarda al salir del campo, como hoy | En iPhone, tocar un botón no le da el foco: "guardar al salir de la fila" ahí no funcionaría. |
| Listas (CA-53) | `/admin/listas` redirige a `/admin/listas/categorias`, y las pestañas son links a las tres rutas que ya existen | La pestaña queda en la URL gratis, y se borra la pantalla del menú. |
| Dependencia nueva | `@fontsource/gloock`, la letra del logo | Es la del diseño aprobado. Se sirve desde el sitio, como las otras dos. |

## Backend

### `GET /api/public/inicio`
Público, sin parámetros.
```json
{
  "categorias": [ { "id": 6, "nombre": "Vestidos", "fotoUrl": "/api/public/fotos/…-med.jpg" } ],
  "recienLlegadas": [ { "id": 12, "nombre": "Top Morley", "precio": 12500, "portadaUrl": "…-med.jpg", "sinStock": false } ]
}
```
- `categorias`: las que tienen prendas activas, de más a menos prendas y después por nombre (RN-2).
- `recienLlegadas`: hasta 5, con el mismo orden que el catálogo (las sin stock, al final).
- Sin datos, las dos listas van vacías, nunca `null`.

### Piezas
| Dónde | Qué |
|---|---|
| `foto/ProcesadorImagen`, `foto/FotoUrls`, `service/FotoService` | la mediana: generarla, nombrarla, guardarla y borrarla con las otras dos |
| `publico/InicioPublico` (record), `CatalogoController`, `CatalogoService` | el endpoint; el armado de las tarjetas se comparte con `listar` |
| `repository/CategoriaRepository` | la consulta de categorías con su foto |
| `publico/CatalogoService.listar` | `portadaUrl` pasa a ser la mediana |
| `ventas/dto/VentaDetalleResponse.Linea`, `VentaConsultaService` | `portadaUrl` en cada línea (miniatura, o `null` si no tiene fotos), con `buscarPortadas` |

## Frontend

### Piezas comunes (`shared/ui/`)
| Pieza | Qué es |
|---|---|
| `styles.css` | `--font-logo` (Gloock); las sombras para el texto sobre fotos, con el contraste anotado; la pantalla de atrás quieta con una hoja abierta; sin animaciones si el celular lo pide |
| `app-logo` | pasa a Gloock |
| `app-icono` | los SVG del lienzo, por nombre |
| `app-barra` | la barra negra de cuatro, con ícono y texto |
| `app-accion-fija` | el botón fijo que reemplaza a la barra |
| `appPestana` | la pestaña subrayada, para botones y para links |
| `app-hoja` y `Confirmacion` | las hojas y la pregunta de sí o no |
| `appBoton`, `appChip`, `appEntrada`, `app-campo`, `app-miniatura` | se ajustan al estilo nuevo, sin cambiar cómo se usan |

### Catálogo (`features/catalogo/`)
| Pantalla | Cambios |
|---|---|
| `layout` | encabezado, barra en el celular y navegación arriba desde `lg:`. Se va el pie |
| `inicio/` (nueva) | cinta, portada, categorías, recién llegadas, y sus estados de carga, error y vacío |
| `grilla` | pasa a `/prendas`: buscador, pestañas, Ordenar y Filtrar; columna de filtros desde `lg:`; recibe el foco cuando se toca "Buscar" |
| `detalle` | fotos con el borde de la siguiente, botón fijo de WhatsApp, "Ver más …"; dos columnas y botones para las fotos desde `lg:` |
| `whatsapp.ts` | sin cambios |

Para "Ver más vestidos" (CA-28), el detalle público suma `categoriaId`.

### Panel (`features/admin/`)
| Pantalla | Cambios |
|---|---|
| `layout` | encabezado blanco fijo con "Salir", barra de cuatro y la hoja de confirmación |
| `panel` | "Hoy" primero, "Para reponer" como fila de fotos con "Ver las N", ventas del mes y más vendidas |
| `prendas/lista` | categorías como pestañas, y solo se marca la inactiva |
| `prendas/editar` | orden nuevo; stock por color con − y +; "Crear prenda" fijo abajo |
| `ventas/lista` | agrupada por día, con una función pura `agruparPorDia` |
| `ventas/detalle` | total como título, fotos, y subtotal y precio por unidad cuando hacen falta |
| `ventas/nueva` | buscador a pantalla completa y "Confirmar venta por $ …" fijo. **La lógica de la venta en curso no se toca** |
| `listas` | pestañas y confirmaciones |
| `login` | estilo nuevo |

El buscador de "Nueva venta" se abre con `?agregar=1` en la URL: así el Atrás del celular lo cierra y vuelve a la venta (CA-51), que sigue viva en su servicio.

## Qué pasa si…
| Caso | Qué se hace |
|---|---|
| Falla o tarda el pedido del inicio | La portada y la barra andan igual. Corte a los 30 segundos (`ESPERA_MAXIMA`), mensaje y "Reintentar". La portada lleva al catálogo sin filtro |
| Falla la actualización por atrás del inicio | Quedan los datos anteriores, sin aviso: son fotos y nombres, no números |
| La categoría de la portada se renombró o quedó sin prendas | La portada lleva al catálogo sin filtro (CA-8) |
| Se toca − o + mientras se está guardando | Al terminar, si el número cambió, se guarda otra vez con el valor nuevo |
| El stock cambió por una venta mientras tanto | 409 y se trae el número actual, como hoy |
| Se sale o se bloquea el celular con un stock sin guardar | Se manda en ese momento. Si falla sin la pantalla abierta, se avisa con el aviso general del panel |
| Se recarga con el buscador de la venta abierto | Vuelve a abrirse, con la venta como la maneja hoy la 005 |
| Una foto no carga | Queda el fondo neutro con el nombre, sin que se mueva nada |

## Tests
- **Backend:** `InicioPublicoIntegrationTest` (orden por cantidad y nombre; foto de la más nueva con stock; todas sin stock; inactivas afuera; sin datos; sin token y sin número de stock); la mediana se genera y se borra; la foto en el detalle de una venta, con y sin fotos.
- **Frontend, lógica:** el guard de links viejos (con filtros, con `fbclid`, con los dos), `agruparPorDia` (hoy, ayer, otro año, página cortada), `Confirmacion` (sí, no, cambio de pantalla) y el guardado del stock (varios toques son un pedido; salir guarda; toque durante el guardado).
- **Frontend, pantallas:** un test por criterio con lógica. Los que ya existen se adaptan buscando por rol y texto, **sin borrar lo que comprueban**.
- **A mano:** 320, 360 y 390 px, 1024 y 1440 px, y un celular de verdad para el teclado de "Buscar", las hojas y el stock. Lighthouse mobile con el build de producción.

## Etapas
Al final de cada una, la app funciona y los tests están en verde.

| # | Etapa | Conceptos nuevos |
|---|---|---|
| 1 | **Piezas comunes:** letra, íconos, pestañas, hojas y confirmación | 💡 servicio que devuelve una promesa |
| 2 | **Marcos:** encabezados, barras y acción fija | |
| 3 | **Backend:** mediana, inicio público y foto en la venta | 💡 `DISTINCT ON` |
| 4 | **Clientas en el celular:** inicio, rutas, catálogo y prenda | 💡 guard que redirige |
| 5 | **Clientas en la computadora** | |
| 6 | **Panel:** inicio, prendas y stock, ventas, listas y login | 💡 guardar con espera (*debounce*) |
| 7 | **Cierre:** prueba a mano, Lighthouse, code review y documentación | |

`tasks.md` divide estas etapas en tareas chicas, para revisar de a una.

## Riesgos
- **La foto de la portada** sigue pendiente. Mientras tanto va una imagen lisa bordó, hecha para el proyecto, y la definitiva se carga después (decisión del usuario, 2026-12-23).
- **Entre las etapas 2 y 6 el panel queda a medias:** marco nuevo con pantallas viejas. Funciona, pero no se mergea hasta terminar.
- **Reviso mi propio código.** El `/code-review` final se hace igual, y conviene que Antigravity o vos le den otra mirada antes del PR.
- **`Nueva venta` es la pantalla más delicada** (005). Solo cambia el template y la apertura del buscador; sus tests tienen que seguir pasando.

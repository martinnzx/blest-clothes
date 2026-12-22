# Plan 006: Dashboard y alertas de stock bajo

**Estado:** ✅ aprobado (2026-12-22) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/006-dashboard`

## Resumen en criollo
La pantalla de inicio del panel hace **un solo pedido** al backend, que devuelve todo junto: alertas, ventas de hoy y del mes, y más vendidas. El backend lo calcula en el momento con las tablas que ya existen: no hay migración ni datos nuevos que guardar.

La pantalla vuelve a pedir los datos cuando se entra, cuando se vuelve de otra app y cuando termina una venta que estaba viajando. Si ya había datos en pantalla, quedan a la vista mientras llegan los nuevos.

```
/admin (Panel)                               Backend
  al entrar            ┐
  al volver de otra app├─ GET /api/admin/dashboard ─▶ DashboardService, 5 consultas:
  terminó una venta    │                              1. variantes con poco stock (prendas activas)
  "Reintentar"         ┘                              2. ventas de hoy
                                                      3. ventas del mes
                                                      4. las 5 más vendidas del mes
                                                      5. las portadas de todas esas prendas
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| Cuántos pedidos | **Uno solo**, `GET /api/admin/dashboard` | Con uno por sección habría cuatro estados de carga y de error, y con mala señal la pantalla quedaría a medias. El costo: si falla una parte, falla todo, y se resuelve con un solo "Reintentar". |
| Dónde vive | Paquete nuevo `com.blest.dashboard`, que usa los repositorios de `catalogo` y `ventas` | Es el paquete previsto en la constitution §3. La dependencia va en un solo sentido: ni `catalogo` ni `ventas` conocen al dashboard. |
| 💡 Más vendidas (CA-15) | Una consulta que agrupa por prenda, suma las unidades, ordena y corta en 5 **en la base** | Traer todos los detalles del mes para sumarlos en Java crece con cada venta. |
| Agrupar por prenda | Por el id de la prenda (detalle → variante → prenda), no por el nombre copiado en el detalle | Si la prenda se renombró, con el nombre copiado aparecería dos veces. Una variante vendida no se puede borrar (005), así que el camino siempre existe. |
| Alertas (CA-4 a CA-6) | El backend las manda **todas**, y la pantalla muestra 5 hasta que se toca "Ver todas" | Son pocos datos (nombre, foto, talles) para un negocio de este tamaño, y "Ver todas" no necesita otro pedido que pueda fallar. |
| Límite de 2 unidades (RN-1) | Se reusa `CatalogoService.POCAS_UNIDADES` | Es el mismo número del aviso del catálogo: con dos constantes, algún día quedarían distintas. |
| "Hoy" y "Este mes" (CA-11) | Se reusan `Periodo` y `VentaRepository.resumirDesde`, calculando "hoy" **una sola vez** por pedido | Los números coinciden con los de Ventas porque salen de la misma consulta. Con un solo "hoy", un pedido justo a medianoche no mezcla dos días. |
| 💡 Volver de otra app (CA-22) | El evento `visibilitychange` del navegador | El celular deja la página dormida: sin esto, al abrirla al día siguiente "Hoy" mostraría las ventas de ayer. Un pedido cada tantos segundos gastaría datos y batería para nada. |
| Dos pedidos a la vez | `switchMap`: uno nuevo cancela al anterior | Una respuesta vieja que llega tarde no puede pisar a la nueva. |
| Conexión colgada | `timeout` de 30 segundos (`ESPERA_MAXIMA`, el que ya usa `VentasApi`) | Con muy mala señal, "Cargando…" podría quedar para siempre, sin "Reintentar". |
| Tarjeta → Ventas con su período (CA-13) | El período de la lista de ventas pasa a vivir en la URL (`/admin/ventas?periodo=mes`), como los filtros del catálogo (003) | Es lo que permite abrirla ya filtrada. De paso, recargar la página o volver Atrás desde una venta conserva el período elegido. |
| Saludo con el email | **Se quita**: el título pasa a ser "Inicio", y se borra `AdminApi` del frontend | Era un pedido más (`/api/admin/me`), con su propio error, solo para mostrar el email. El endpoint del backend queda: lo usan los tests de seguridad. |
| Dependencias y migraciones nuevas | **Ninguna** | Los índices de la V4 (`ix_venta_fecha` y el único de `detalle_venta`) ya cubren las consultas de ventas. |

## Backend

### Endpoint
`GET /api/admin/dashboard`, sin parámetros. Exige login por estar bajo `/api/admin/**` (401 sin token).

```json
{
  "alertas": [
    { "prendaId": 7, "nombre": "Top Morley", "portadaUrl": "/api/public/fotos/…-min.jpg",
      "variantes": [ { "talle": "S", "color": "Negro", "stock": 1 },
                     { "talle": "M", "color": "Negro", "stock": 0 } ] }
  ],
  "hoy": { "cantidad": 2, "total": 48000 },
  "mes": { "cantidad": 31, "total": 912000 },
  "masVendidas": [
    { "prendaId": 7, "nombre": "Top Morley", "portadaUrl": null, "activa": true, "unidades": 12 }
  ]
}
```
Sin datos, las listas van vacías (`[]`) y los resúmenes en 0, nunca `null`. `portadaUrl` es `null` si la prenda no tiene fotos.

### Piezas
| Dónde | Qué |
|---|---|
| `dashboard/controller/DashboardController` | El endpoint |
| `dashboard/service/DashboardService` | `obtener()`, con `@Transactional(readOnly = true)`: hace las consultas y arma la respuesta |
| `dashboard/dto/` | `DashboardResponse`, `AlertaStockResponse`, `VarianteEnAlertaResponse` y `MasVendidaResponse`. Para "hoy" y "mes" se reusa `ResumenVentasResponse` |
| `catalogo/repository/VarianteRepository` | `buscarConStockHasta(int maximo)`: variantes de prendas activas con ese stock o menos, con prenda, talle y color en la misma consulta (`@EntityGraph`) |
| `ventas/repository/VentaRepository` | `buscarMasVendidas(LocalDate desde, Limit limite)`: proyección con id, nombre, activa y unidades |

### Consultas
```sql
-- Alertas (JPQL)
SELECT v FROM Variante v
WHERE v.prenda.activa = true AND v.stock <= :maximo
ORDER BY lower(v.prenda.nombre), v.prenda.id, v.talle.orden, lower(v.color.nombre), v.id

-- Más vendidas (JPQL), con Limit.of(5)
SELECT p.id AS prendaId, p.nombre AS nombre, p.activa AS activa, SUM(d.cantidad) AS unidades
FROM DetalleVenta d JOIN d.venta ve JOIN d.variante va JOIN va.prenda p
WHERE ve.fecha >= :desde AND ve.anuladaEn IS NULL
GROUP BY p.id, p.nombre, p.activa
ORDER BY SUM(d.cantidad) DESC, lower(p.nombre), p.id
```
- **Agrupar las alertas:** el service junta las variantes por **id** de prenda en un `LinkedHashMap`, que respeta el orden de la consulta. Dos prendas pueden tener el mismo nombre. Después ordena para que queden primero las que tienen alguna variante con stock mayor que 0 (CA-5); ese orden es estable, así que dentro de cada grupo se mantiene el nombre.
- **Portadas:** `PrendaRepository.buscarPortadas`, una sola vez, con los ids de las alertas y de las más vendidas juntos. Sin ids, no se consulta. Si una prenda trae dos, vale la primera, igual que en `PrendaListadoService`.
- Son siempre 5 consultas como máximo, sin importar cuántas prendas haya (sin N+1).

## Frontend

### Piezas
| Pieza | Qué hace |
|---|---|
| `features/admin/panel/dashboard-api.ts` | `DashboardApi.obtener()` y los tipos de la respuesta. Con `timeout` |
| `features/admin/panel/panel.ts` y `.html` | La pantalla: estados, recargas y secciones |
| `features/admin/panel/alertas/` | La lista de alertas, con "Ver todas" |
| `shared/ui/miniatura.ts` | La foto cuadrada de una prenda, o "Sin foto". La usan las alertas y las más vendidas. Las otras listas no se tocan |
| `features/admin/layout/layout.html` | La barra pasa a 5 columnas, con "Inicio" primero |
| `features/admin/ventas/lista/` | El período sale de la URL |
| `features/admin/admin-api.ts` | Se borra |

### Estados de la pantalla
Tres signals: `datos` (la última respuesta buena, o `null`), `cargando` y `error`. Un pedido nuevo **no borra** `datos`.

| `datos` | Situación | Qué se ve | CA |
|---|---|---|---|
| no hay | cargando | "Cargando…" | 19 |
| no hay | falló | "No pudimos cargar el inicio. Revisá la conexión y probá de nuevo." y "Reintentar" | 20 |
| hay | cargando | Los datos anteriores, sin parpadeo | 22 |
| hay | falló | Los datos anteriores y arriba "No pudimos actualizar: estos datos pueden estar viejos." con "Reintentar" | 23 |
| hay | reintentando después de un fallo | Lo mismo, con el botón en "Actualizando…" hasta que llegue la respuesta (corregido en la T08) | 23 |
| hay | todo bien | Los datos | — |

"Registrar una venta" y "Cargar una prenda" están fuera de esos estados: se ven siempre.

### Cuándo se piden los datos
- Al crear el componente. Angular lo crea de nuevo cada vez que se entra a `/admin`, así que cubre el CA-21.
- Cuando `document` pasa a visible (`visibilitychange`).
- Cuando cambia `VentasApi.cambios()`, como ya hace la lista de ventas.
- Cuando cambia `PrendasApi.cambios()`, que sube al terminar cualquier cambio de una prenda (agregado en la T08). El stock se guarda al salir del campo: al tocar "Inicio" enseguida, el inicio podía leer antes de que se guardara y dejar la alerta vieja (CA-8).
- Con "Reintentar".

Todo entra en el mismo `switchMap`, y el error se atrapa **adentro**: si se atrapa afuera, el primer error corta el flujo y no se vuelve a pedir nada. Todo se limpia al salir de la pantalla (`takeUntilDestroyed`). Un 401 lo maneja el interceptor (CA-25).

### La pantalla, a 360 px
1. "Inicio" como título y el botón "Registrar una venta", de ancho completo.
2. **Stock bajo**, con el total de prendas en alerta. Cada tarjeta es un enlace a la prenda, con la miniatura, el nombre y una línea por variante: "S · Negro: queda 1". "Agotado" va en color de error y las otras en color de alerta; el texto ya lo dice, así que no depende del color.
3. **Ventas:** "Hoy" y "Este mes" en una columna, y en dos desde `sm:`. Cada una es un enlace a `/admin/ventas?periodo=…`.
4. **Más vendidas del mes:** lista numerada, cada una con miniatura, nombre, unidades y la etiqueta "Inactiva" si corresponde.
5. "Cargar una prenda", como botón secundario.

### Barra de abajo
`grid-cols-5`. A 320 px, cada botón mide 64 px de ancho y 56 de alto, y "Prendas", el texto más largo, entra con `text-sm`. "Inicio" lleva `[routerLinkActiveOptions]="{ exact: true }"`: sin eso quedaría marcada en todas las pantallas, porque todas las rutas del panel empiezan con `/admin`.

### Período en la URL (lista de ventas)
- `periodo` sale de `queryParamMap`; si falta o no es válido, es `hoy`, como ahora.
- Tocar un chip navega con `queryParams: { periodo }` y `replaceUrl: true`: así Atrás no recorre los chips uno por uno.
- Tocar "Ventas" en la barra vuelve a "Hoy".

## Tests
**Backend**
- `DashboardServiceTest` (Mockito y reloj fijo):
  - agrupa por prenda, también con dos del mismo nombre; las que están por agotarse van antes que las agotadas;
  - sin prendas no consulta portadas;
  - a las 22:00 de Argentina del último día del mes (en UTC ya es el mes siguiente), "hoy" y "mes" son los de Argentina.
- `DashboardIntegrationTest` (Testcontainers):
  - stock 0, 1, 2 y 3; una prenda inactiva y una sin variantes no aparecen;
  - los resúmenes son iguales a los de `/api/admin/ventas/resumen`;
  - más vendidas: suma talles y colores, corta en 5, desempata por nombre, no cuenta anuladas ni ventas del mes anterior, incluye inactivas y usa el nombre actual de una prenda renombrada;
  - base vacía: listas vacías y ceros; sin token, 401.

**Frontend**
- `panel.spec.ts`: cada fila de la tabla de estados; que un error no muestre ceros ni "nada para reponer"; la recarga al volver a ser visible y al cambiar `cambios()`; que una respuesta vieja no pise a la nueva; que después de un error se pueda volver a pedir; que los dos botones se vean siempre.
- `alertas.spec.ts`: 5 y "Ver todas", los tres textos de stock, el enlace y la lista vacía.
- `layout.spec.ts`: los cinco botones, e "Inicio" sin marcar cuando se está en Prendas.
- `lista.spec.ts` de ventas: abre con el período de la URL, uno inválido cae en Hoy y tocar un chip cambia la URL.

**Manual, a 360 y 320 px:** la barra, reponer un stock y ver que la alerta se va, anular una venta y ver los números, cortar la conexión (DevTools, "Offline") con y sin datos en pantalla, y volver de otra app en un celular real.

## Riesgos
- **Muchas prendas agotadas:** si la dueña no desactiva lo que ya no repone, la lista crece. Se reduce con el orden (CA-5) y mostrando 5. Si molesta, se evalúa silenciar una variante.
- **Cambia una pantalla de la 005** (la lista de ventas): los tests actuales tienen que seguir en verde, adaptando solo la forma de elegir el período.

## Orden de implementación (para `tasks.md`)
1. 💡 Backend: consultas nuevas en los repositorios.
2. Backend: `DashboardService` y el endpoint.
3. Frontend: período de la lista de ventas en la URL.
4. 💡 Frontend: `DashboardApi`, los estados y las recargas del panel, con las tarjetas de ventas.
5. Frontend: alertas, miniatura y más vendidas.
6. Frontend: "Inicio" en la barra.
7. Prueba manual a 360 y 320 px.

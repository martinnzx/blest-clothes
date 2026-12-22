# Plan 005: Registro de ventas

**Estado:** ✅ aprobado (2026-12-21) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/005-ventas`

## Resumen en criollo
La barra del panel suma **Ventas**. Desde ahí la dueña toca "Nueva venta", busca la prenda, toca el talle y color y confirma. El backend hace todo en una sola transacción: bloquea las prendas, controla el stock, lo descuenta y guarda la venta. Si algo falla, no queda nada a medias.

El backend vive en el paquete nuevo `com.blest.ventas`, bajo `/api/admin/ventas` (ya protegido por la 001). Para buscar prendas y ver su stock se reusa la API de la 002.

```
/admin/ventas/nueva                         Backend
  buscar ──── GET /api/admin/prendas?q ───▶ (ya existe, 002)
  elegir ──── GET /api/admin/prendas/7 ───▶ (ya existe) variantes con su stock
  confirmar ─ POST /api/admin/ventas ─────▶ VentaService, en 1 transacción:
                                             1. bloquea las prendas, siempre por id ascendente
                                             2. ¿ya se registró esta clave? → devuelve esa venta
                                             3. controla el stock de TODAS las líneas
                                             4. descuenta y guarda venta + detalles
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| 💡 Dos ventas a la vez (CA-14) | **Bloqueo pesimista** con el `PrendaRepository.bloquear` que ya existe, sobre cada prenda de la venta | Es el mismo candado que usa la edición de stock, así que también ordena una venta con un cambio de stock a mano. Con bloqueo optimista (`@Version`), la dueña vería un error y tendría que reintentar. |
| Evitar deadlocks | Las prendas se bloquean **siempre por id ascendente** | Si una venta bloquea A y espera B, y otra bloquea B y espera A, se traban las dos. Con el mismo orden, no puede pasar. |
| Leer después de bloquear | Antes del bloqueo solo se consultan ids de prenda. Las variantes se cargan **después** | Si se cargan antes, Hibernate se queda con el stock viejo en memoria. |
| 💡 Doble toque y reintentos (CA-8) | El botón se deshabilita mientras viaja el pedido, y además el frontend manda una **clave de idempotencia** (un UUID por venta) con índice único en la base. Repetir la clave devuelve la venta ya registrada | Deshabilitar el botón no cubre el caso típico del celular: la venta se guardó, pero se cortó la conexión antes de la respuesta. Sin la clave, el reintento descontaría dos veces. |
| Copia de los datos (CA-19) | El detalle guarda nombre de prenda, talle, color y precio, además del `variante_id` | La copia mantiene fiel el historial. El `variante_id` permite devolver el stock al anular. |
| Estado de la venta | Una columna `anulada_en`, nula si está registrada | Dice si está anulada y cuándo, sin dos columnas que se puedan contradecir. |
| Fecha (RN-6) | `fecha DATE` (`LocalDate`) y aparte `creado_en TIMESTAMPTZ`. "Hoy" sale del `Clock` con la zona `America/Argentina/Buenos_Aires` | El `Clock` está en UTC: sin la zona, desde las 21:00 "hoy" ya sería mañana. La fecha futura se controla en el service, porque `@PastOrPresent` usa la zona del servidor. |
| Total cobrado | El frontend siempre manda `total`. El backend calcula `subtotal` con sus precios | El total es lo que la dueña vio y cobró. Si el precio cambió en el medio, la diferencia queda a la vista. |
| Importes | `long` / `BIGINT` para subtotal y total, `int` para el precio unitario | Sumar precios por cantidad puede pasar el tope de un `int`. |
| Borrar lo vendido (CA-23, CA-24) | Una interfaz `VariantesVendidas` en `catalogo.service`, que implementa `ventas`. La clave foránea sin cascada es la última línea | `ventas` ya depende de `catalogo`. Con la interfaz, `catalogo` no depende de `ventas` y no hay un ciclo entre paquetes. |
| Totales del período (CA-17) | Un endpoint aparte, `/ventas/resumen` | La lista está paginada: sumar lo que se ve en pantalla daría mal. |
| Vender cuenta como modificar la prenda | Sí, llama a `registrarCambio`, igual que cambiar el stock | Mantiene la regla actual. **Efecto:** lo recién vendido aparece primero en el listado de Prendas. |
| Aviso al bajar el stock a mano (CA-27) | Aparece en la fila **después** de guardar un número menor, con un link a "Nueva venta". Queda hasta que se vuelve a tocar esa fila | El stock se guarda solo al salir del campo: un aviso que se viera solo mientras escribe desaparecería enseguida. Dice el número anterior, para poder volver atrás. |
| Dependencias nuevas | **Ninguna** | — |

## Backend

### Base de datos: `V4__crear_tablas_ventas.sql`
```sql
CREATE TABLE venta (
    id         BIGSERIAL   PRIMARY KEY,
    clave      UUID        NOT NULL UNIQUE,               -- idempotencia (CA-8)
    fecha      DATE        NOT NULL,                      -- el día de la venta, lo elige la dueña
    creado_en  TIMESTAMPTZ NOT NULL,                      -- cuándo se cargó
    subtotal   BIGINT      NOT NULL CHECK (subtotal > 0),
    total      BIGINT      NOT NULL CHECK (total > 0),    -- lo cobrado
    medio_pago VARCHAR(20) CHECK (medio_pago IN ('EFECTIVO', 'TRANSFERENCIA')),
    anulada_en TIMESTAMPTZ                                -- null = registrada
);
CREATE INDEX ix_venta_fecha ON venta (fecha DESC, id DESC);

CREATE TABLE detalle_venta (
    id              BIGSERIAL    PRIMARY KEY,
    venta_id        BIGINT       NOT NULL REFERENCES venta (id),
    variante_id     BIGINT       NOT NULL REFERENCES variante (id),  -- sin cascada: lo vendido no se borra
    prenda_nombre   VARCHAR(100) NOT NULL,
    talle_nombre    VARCHAR(20)  NOT NULL,
    color_nombre    VARCHAR(30)  NOT NULL,
    precio_unitario INT          NOT NULL CHECK (precio_unitario > 0),
    cantidad        INT          NOT NULL CHECK (cantidad > 0),
    CONSTRAINT ux_detalle_venta UNIQUE (venta_id, variante_id)
);
CREATE INDEX ix_detalle_venta_variante ON detalle_venta (variante_id);
```

### Piezas (`com.blest.ventas`)
| Capa | Piezas |
|---|---|
| `domain` | `Venta` (con sus detalles, `cascade = ALL`), `DetalleVenta`, `MedioPago` (enum guardado como texto) |
| `repository` | `VentaRepository`: bloquear una venta, detalle con `@EntityGraph`, página por fecha, unidades por venta y resumen del período. `VarianteRepository` (en `catalogo`): ids de prenda de unas variantes, y variantes con su prenda, talle y color |
| `dto` | `VentaRequest`, `LineaVentaRequest`, `VentaTarjetaResponse`, `VentaDetalleResponse`, `ResumenVentasResponse` |
| `service` | `VentaService` (registrar y anular), `VentaConsultaService` (lista, resumen y detalle), `Periodo` (enum con su fecha de inicio), `VariantesVendidasEnVentas` |
| `controller` | `VentaController`, `PeriodoConverter` (igual que `OrdenConverter`) |

En `catalogo` se suman `Variante.descontar(cantidad)`, que rechaza dejar el stock negativo, y `Variante.reponer(cantidad)`. `PrendaService.borrar` y `quitarVariante` consultan `VariantesVendidas`.

### Endpoints (bajo `/api/admin/ventas`)
| Método y ruta | Qué hace | CA |
|---|---|---|
| `POST /` | 201 con el detalle; 200 si la clave ya estaba registrada. 400 por datos inválidos, fecha futura o variante repetida. 409 si falta stock o la variante ya no existe | 6-14, 25, 26 |
| `GET /?periodo&page` | Página de 20, por `fecha` e `id` descendentes | 16, 17 |
| `GET /resumen?periodo` | `{cantidad, total}`, sin las anuladas | 17 |
| `GET /{id}` | El detalle; 404 si no existe | 18, 19 |
| `POST /{id}/anulacion` | 200 con el detalle; 409 si ya estaba anulada | 21, 22 |

`periodo` es `hoy`, `semana`, `mes` o `todas` (por defecto). La semana arranca el lunes.

Cuerpo del alta:
```json
{ "clave": "0b8e…", "fecha": "2026-12-20", "total": 30000, "medioPago": "EFECTIVO",
  "lineas": [{ "varianteId": 12, "cantidad": 2 }] }
```
- Validación: entre 1 y 50 líneas, cantidad de 1 a 999, total entero mayor que 0. `medioPago` puede ser `null`.
- El 409 de stock nombra **todas** las líneas que fallan: "No alcanza el stock de Top Morley (M · Negro): quedan 1."

### Stock a mano (cambio sobre la 002)
`PUT /api/admin/prendas/{id}/variantes/{vid}` ahora recibe `{stock, stockAnterior}`. Si `stockAnterior` no es el stock actual, responde 409 con el actual (CA-28).

### Anular
En una transacción: bloquea la venta (así dos anulaciones a la vez no devuelven el stock dos veces), controla que no esté anulada, bloquea las prendas por id ascendente, devuelve el stock y completa `anulada_en`.

## Frontend (`features/admin/ventas/`)
| Pieza | Qué hace |
|---|---|
| `ventas-api.ts` | Todas las URLs de ventas |
| `venta-en-curso.ts` | La lógica de la venta que se arma, sin pantalla: líneas, tope de stock, total a mano y clave. Con sus propios tests |
| `nueva/` | La pantalla de registro |
| `lista/` | Resumen, chips de período, tarjetas, "Ver más" y los estados cargando, error y vacío |
| `detalle/` | La venta completa y el botón "Anular venta", con `window.confirm` como en el resto del panel |
| `shared/fecha.ts` | "Hoy" en hora de Argentina y el formato de fecha para mostrar |
| `app.routes.ts` y `layout.html` | Rutas `ventas`, `ventas/nueva` y `ventas/:id`, y la barra de abajo con 4 columnas |
| `prendas/editar/variantes/` | El aviso al bajar el stock a mano (CA-27) |
| `panel.html` | Un acceso rápido a "Registrar una venta" |

**Pantalla "Nueva venta", a 360 px:**
1. Buscador (espera 300 ms) con las tarjetas de resultado.
2. Al tocar una prenda, se despliegan sus combinaciones como `appChip`; las que no tienen stock van tachadas. Un toque la agrega y limpia el buscador.
3. Las líneas agregadas, con botones − y + de 44 px y "Quitar".
4. Total editable, medio de pago en chips y fecha (`<input type="date">` con `max` en hoy).
5. "Confirmar venta" de ancho completo, al final.

La venta común queda en: buscar, tocar la prenda, tocar la combinación y confirmar (RN-9).

**Clave de idempotencia** (corregido en la T10, después del code review): se renueva si cambia algún dato de la venta, pero **solo antes de enviarla**. El pedido enviado se guarda tal cual, y mientras viaja la venta no se puede editar. Según la respuesta:
- **registrada:** aviso y a la lista de ventas;
- **rechazada** (por ejemplo, un 409 por stock): no se registró, así que se puede corregir y confirmar de nuevo;
- **resultado incierto** (se cortó la conexión o un 5xx): la venta sigue bloqueada y solo se puede reenviar **el mismo pedido, con la misma clave**. También queda guardada en el celular (`localStorage`), así que sigue ahí si se sale de la pantalla o se recarga la página. Se puede descartar, con una confirmación.

La primera versión del plan dejaba editar en los dos casos: la clave cambiaba y el reintento podía registrar la venta dos veces.

## Tests
**Backend**
- `VentaService` (Mockito): subtotal, copia de datos, prenda inactiva, fecha futura, variante repetida, stock insuficiente sin descontar nada, clave repetida, orden del bloqueo, anular y anular dos veces.
- `Periodo`, con reloj fijo: lunes, domingo, primer día del mes y las 22:00 de Argentina (que en UTC ya es el día siguiente).
- Integración con Testcontainers: cada endpoint, el acceso sin token (401), el historial después de renombrar una prenda, y los 409 al borrar una prenda o variante vendida.
- **Concurrencia, con dos hilos reales:** dos ventas de la última unidad, y dos pedidos con la misma clave.

**Frontend**
- `venta-en-curso`: sumar la misma combinación, tope de stock, total a mano y su aviso, renovación de la clave.
- Las tres pantallas: estados, filtros, doble toque y error que conserva lo cargado.
- `fecha.ts`, con hora cerca de la medianoche.

**Manual a 360 px:** registrar, vender con descuento, cargar una venta de ayer, anular y ver el stock en el catálogo.

## Riesgos
- **Stock descontado dos veces:** si la dueña ya lo bajó a mano y después carga la venta (RN-10). Se reduce con dos avisos: al bajar el stock a mano (CA-27) y en "Nueva venta" al elegir una fecha anterior. La dueña tiene que cargar solo las ventas hechas desde que empieza a usar la función.
- **Orden de los pasos:** la V4 y el bloqueo van primero, con sus tests de concurrencia, antes de hacer pantallas.

## Orden de implementación (para `tasks.md`)
1. Migración, entidades y repositorios.
2. 💡 Registrar una venta, con bloqueo e idempotencia.
3. Lista, resumen y detalle.
4. Anular, y proteger lo vendido.
5. Frontend: API, fecha y `venta-en-curso`.
6. Frontend: "Nueva venta".
7. Frontend: lista, detalle, anular y barra de navegación.
8. Frontend: avisos para no descontar dos veces.
9. Prueba manual a 360 px.

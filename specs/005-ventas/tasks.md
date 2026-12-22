# Tasks 005: Registro de ventas

**Estado:** ✅ implementadas (T01–T09, 2026-12-21), lista para `/code-review` · **Spec:** [`spec.md`](spec.md) · **Plan:** [`plan.md`](plan.md) · **Rama:** `feature/005-ventas`

Las implementa **Antigravity**, de a una, con el ciclo de `AGENTS.md` ("Si sos el implementador"):
1. preguntarle al usuario qué conceptos de la tarea no conoce, y explicarlos en el chat cuando dé el sí;
2. implementar solo esa tarea;
3. correr los tests;
4. tildarla y anotar el resultado debajo;
5. registrar en `MEMORY.md` las decisiones nuevas;
6. esperar la revisión del usuario.

Commits solo cuando el usuario los pida. Antes de cada tarea, leer `backend/AGENTS.md` o `frontend/AGENTS.md`, según el lado.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

**Rutas:** en las tareas de backend (T01 a T04) son relativas a `backend/src/main/java/com/blest/`, y sus tests van en el mismo paquete dentro de `backend/src/test/java/com/blest/`. En las de frontend (T05 a T08) son relativas a `frontend/src/app/`.

**Tests:** backend, `cd backend && ./mvnw verify` (con Docker corriendo). Frontend, `cd frontend && npm test`. Al empezar hay 218 y 178 en verde.

---

## Backend

- [x] **T01: Tablas, entidades y repositorios.** 💡 🧪
  - **Concepto:** relación cabecera-detalle, y por qué el detalle copia el nombre y el precio.
  - **Archivos:** crea `backend/src/main/resources/db/migration/V4__crear_tablas_ventas.sql`; `ventas/domain/Venta.java`, `DetalleVenta.java` y `MedioPago.java`; `ventas/repository/VentaRepository.java`; `catalogo/repository/VarianteRepository.java`. Toca `catalogo/domain/Variante.java`.
  - **Qué hacer:**
    - la migración, tal cual está en el plan ("Base de datos");
    - `MedioPago`: `EFECTIVO` y `TRANSFERENCIA`, guardado con `@Enumerated(EnumType.STRING)`;
    - `Venta`: los campos de la tabla, un `Set<DetalleVenta>` con `cascade = ALL` y `@OrderBy("id")`, `agregarDetalle`, `isAnulada()` y `anular(Instant ahora)`. Sin setters, como `Prenda`;
    - `DetalleVenta`: `@ManyToOne(LAZY)` a `Venta` y a `Variante`, más la copia de prenda, talle, color y precio. El constructor recibe la `Variante` y la cantidad, y copia los datos de ahí;
    - `Variante`: `descontar(int cantidad)`, que lanza `IllegalStateException` si el stock quedaría negativo, y `reponer(int cantidad)`;
    - `VarianteRepository`: `buscarPrendaIds(Collection<Long> varianteIds)`, que devuelve **solo ids** de prenda, sin repetir y ascendentes; y `findAllByIdIn(Collection<Long> ids)` con `@EntityGraph` de prenda, talle y color;
    - `VentaRepository`: `findByClave(UUID)` y `findDetalleById(Long)`, los dos con `@EntityGraph` de detalles.
  - **Cómo se prueba:** `VarianteTest` (descontar, descontar de más, reponer) y `VentaRepositoryIntegrationTest`: guarda una venta con 2 detalles y la vuelve a leer; la base rechaza una clave repetida, una cantidad 0 y borrar una variante vendida; `buscarPrendaIds` no repite y ordena.
  - **Terminada cuando:** la app arranca (`ddl-auto: validate` acepta las entidades) y `./mvnw verify` está en verde.
  - **Resultado (2026-12-21):** `./mvnw verify` en verde (**229** tests de backend, +11: 4 en `VarianteTest` y 7 en `VentaRepositoryIntegrationTest`). La app arranca con `ddl-auto: validate` validando la `V4` y las nuevas entidades. Sin diferencias con el plan; como guarda defensiva, `Variante.descontar`/`reponer` rechazan cantidades ≤ 0 con `IllegalArgumentException` y `Venta.anular` lanza `IllegalStateException` si ya estaba anulada.

- [x] **T02: Registrar una venta.** 💡 🧪
  - **Conceptos:** bloqueo pesimista y deadlocks; idempotencia; "hoy" según la zona horaria.
  - **Archivos:** crea `shared/ZonaNegocio.java`; `ventas/dto/VentaRequest.java`, `LineaVentaRequest.java` y `VentaDetalleResponse.java`; `ventas/service/VentaService.java`; `ventas/controller/VentaController.java`.
  - **Qué hacer:**
    - `ZonaNegocio`: la constante `America/Argentina/Buenos_Aires` y `static LocalDate hoy(Clock clock)`;
    - `VentaRequest`: `clave` (UUID), `fecha`, `total`, `medioPago` (opcional) y `lineas` (de 1 a 50, con `@Valid`). `LineaVentaRequest`: `varianteId` y `cantidad` (de 1 a 999). `total` y `cantidad` son `BigDecimal` con `@Digits(integer = …, fraction = 0)`, como en `StockRequest`, para rechazar decimales; el total admite hasta 12 dígitos;
    - `VentaService.registrar`, `@Transactional`, **en este orden**:
      1. fecha futura o variante repetida en las líneas → `DatosInvalidosException`;
      2. `buscarPrendaIds` y `PrendaRepository.bloquear` por cada id, en orden ascendente;
      3. `findByClave`: si ya existe, devolver esa venta sin tocar el stock;
      4. **recién ahora** cargar las variantes. Si falta alguna → `ConflictoException`: "Una de las prendas elegidas ya no existe. Quitala de la venta y elegila de nuevo.";
      5. controlar el stock de todas las líneas y juntar las que no alcanzan → una sola `ConflictoException`, con el texto del plan ("Endpoints");
      6. descontar, llamar a `registrarCambio` una vez por prenda, calcular el subtotal en `long` y guardar;
    - se puede vender una prenda inactiva (RN-5): no controlar `activa`;
    - `POST /api/admin/ventas`: 201 con `Location` si es nueva, 200 si la clave ya estaba. El service tiene que informar cuál de los dos casos fue;
    - `VentaDetalleResponse`: id, fecha, creadoEn, subtotal, total, medioPago, anuladaEn y las líneas (prendaId, prenda, talle, color, precioUnitario, cantidad).
  - **Cómo se prueba:**
    - `VentaServiceTest` (Mockito y reloj fijo): los casos de `VentaService` del plan, menos anular. Con el reloj a las `2026-12-22T01:00:00Z` (22:00 del 21 en Argentina), el 21 se acepta y el 22 se rechaza. El orden del bloqueo se controla con `InOrder`;
    - `RegistrarVentaIntegrationTest`: 201 y stock descontado; total distinto del subtotal; 400 por cada validación; 409 con dos líneas sin stock, y ninguna variante descontada; misma clave dos veces → 201, 200 y un solo descuento; sin token → 401;
    - `VentaConcurrenteIntegrationTest`, **sin** `@Transactional` y con limpieza en `@AfterEach` (`detalle_venta`, `venta` y `prenda`, en ese orden; ver `BloqueoPrendaIntegrationTest`): dos hilos venden la última unidad → una venta, un `ConflictoException` y stock 0; dos hilos con la misma clave → una venta y un solo descuento.
  - **Terminada cuando:** se cumplen CA-6, CA-8, CA-10, CA-12 a CA-14, CA-25 y CA-26 del lado del backend, con `./mvnw verify` en verde.
  - **Resultado (2026-12-21):** `./mvnw verify` en verde (**252** tests de backend, +23: 9 en `VentaServiceTest`, 12 en `RegistrarVentaIntegrationTest` y 2 en `VentaConcurrenteIntegrationTest`). Sin diferencias con el plan; en `LineaVentaRequest.cantidad` se usó `@Digits(integer = 9, fraction = 0)` junto con `@Max(999)` para que `1000` dispare solo el mensaje de tope y no el de entero.

- [x] **T03: Lista, resumen y detalle.** 💡 🧪
  - **Concepto:** consultas de agregación (`COUNT`, `SUM`, `GROUP BY`) con proyecciones.
  - **Archivos:** crea `ventas/service/Periodo.java`, `ventas/service/VentaConsultaService.java`, `ventas/controller/PeriodoConverter.java`, `ventas/dto/VentaTarjetaResponse.java` y `ResumenVentasResponse.java`. Toca `VentaRepository` y `VentaController`.
  - **Qué hacer:**
    - `Periodo`: `HOY`, `SEMANA`, `MES` y `TODAS`, con su valor de URL en minúscula (igual que `catalogo/publico/Orden`) y `desde(LocalDate hoy)`: hoy, el lunes de esta semana, el día 1 del mes, o `LocalDate.of(1, 1, 1)` para todas. No hace falta fecha de fin: no hay ventas futuras;
    - `GET /api/admin/ventas?periodo&page`: `PaginaResponse` de 20, con orden fijo por `fecha` e `id` descendentes. Cada tarjeta lleva id, fecha, total, unidades (la suma de las cantidades) y anulada. Las unidades salen de **una** consulta agrupada por los ids de la página, como `sumarStock` en `PrendaRepository`: sin N+1;
    - `GET /resumen?periodo`: `{cantidad, total}` sin las anuladas, y 0 si no hay ventas (`COALESCE`);
    - `GET /{id}`: el detalle, o 404 "No existe la venta".
  - **Cómo se prueba:** `PeriodoTest` (un lunes, un domingo, el día 1, y una semana que cruza de mes) y `ConsultarVentasIntegrationTest`: orden, paginación, cada período, resumen sin anuladas, período vacío, período inválido → 400, 404, y el detalle que conserva nombre y precio después de editar la prenda (CA-19).
  - **Terminada cuando:** se cumplen CA-16 a CA-19 del lado del backend, con `./mvnw verify` en verde.
  - **Resultado (2026-12-21):** `./mvnw verify` en verde (**265** tests de backend, +13: 5 en `PeriodoTest` y 8 en `ConsultarVentasIntegrationTest`). Sin diferencias con el plan; en `VentaRepository` se agregó `findDetalleConVariantesById` solo para lectura (`GET /{id}`, evita N+1 al armar `prendaId`) manteniendo `findDetalleById` sin variantes para la anulación de la T04.

- [x] **T04: Anular, y proteger lo vendido.** 💡 🧪
  - **Concepto:** invertir una dependencia con una interfaz, para que `catalogo` no dependa de `ventas`.
  - **Archivos:** crea `catalogo/service/VariantesVendidas.java` y `ventas/service/VariantesVendidasEnVentas.java`. Toca `VentaRepository`, `VentaService`, `VentaController` y `catalogo/service/PrendaService.java`, con sus tests.
  - **Qué hacer:**
    - `VentaRepository.bloquear(Long id)`: `SELECT id … FOR UPDATE` nativo, igual que el de `PrendaRepository`;
    - `VentaService.anular`, `@Transactional`: bloquear la venta, cargarla (404 si no existe), si ya está anulada → `ConflictoException` "Esta venta ya está anulada.", bloquear las prendas por id ascendente, **recién ahí** cargar las variantes, reponer, llamar a `registrarCambio` y anular. Ojo: al cargar la venta, no traer las variantes en el `@EntityGraph`, para no quedarse con el stock viejo;
    - `POST /api/admin/ventas/{id}/anulacion` → 200 con el detalle;
    - `VariantesVendidas`: `boolean seVendio(Long varianteId)` y `boolean seVendioAlguna(Long prendaId)`. La implementa `ventas` con dos consultas `exists`. Cuentan también las anuladas (RN-7);
    - `PrendaService`, después de bloquear la prenda:
      - `borrar`, si se vendió: "Esta prenda tiene ventas, así que no se puede borrar. Dejala inactiva.";
      - `quitarVariante`, si se vendió (antes del control de la última variante): "Esta variante tiene ventas, así que no se puede quitar. Dejá su stock en 0.".
  - **Cómo se prueba:** en `VentaServiceTest`, anular y anular dos veces. En `PrendaServiceTest`, sumar el doble de `VariantesVendidas` y los dos casos nuevos. `AnularVentaIntegrationTest`: el stock vuelve, el resumen baja, la venta sigue en la lista, 409 la segunda vez, 404, y los 409 al borrar una prenda y quitar una variante vendidas (también con la venta anulada). Una variante que nunca se vendió se sigue pudiendo quitar.
  - **Terminada cuando:** se cumplen CA-21 a CA-24 del lado del backend, y `./mvnw verify` está en verde. En `catalogo` no hay ningún `import com.blest.ventas`.
  - **Resultado (2026-12-21):** `./mvnw verify` en verde (**275** tests de backend, +10: 3 en `VentaServiceTest`, 2 en `PrendaServiceTest` y 5 en `AnularVentaIntegrationTest`). Verificado que `catalogo` no tiene ningún `import com.blest.ventas`. Sin diferencias con el plan; el backend de la 005 quedó completo.

## Frontend

- [x] **T05: API, fechas y la lógica de la venta en curso.** 🧪
  - **Archivos:** crea `features/admin/ventas/ventas-api.ts`, `features/admin/ventas/venta-en-curso.ts` y `shared/fecha.ts`, cada uno con su `.spec.ts`.
  - **Qué hacer:**
    - `ventas-api.ts`: `@Service()` con `registrar`, `listar(periodo, pagina)`, `resumen(periodo)`, `detalle(id)` y `anular(id)`, y las interfaces de las respuestas. Mismo estilo que `prendas-api.ts`;
    - `shared/fecha.ts`: `hoyEnArgentina(ahora = new Date())` → `"2026-12-21"`, con `Intl.DateTimeFormat` y la zona `America/Argentina/Buenos_Aires`; `formatearFecha("2026-12-21")` → `"21/12/2026"`, **partiendo el texto**. No usar `new Date("2026-12-21")`: lo toma como UTC y en Argentina muestra el día anterior;
    - `venta-en-curso.ts`: una clase con signals, sin HTTP ni pantalla:
      - `lineas` (varianteId, prenda, talle, color, precio, stock, cantidad), `fecha`, `medioPago`, y los `computed` `subtotal`, `total` y `sePuedeConfirmar`;
      - `agregar` (si la combinación ya está, suma 1), `cambiarCantidad` (entre 1 y el stock, como mucho 999) y `quitar`;
      - `escribirTotal`: el total a mano. Si después cambian las líneas, vuelve al calculado y `avisoDescuento` pasa a `true`, hasta que se escriba otro total o se descarte el aviso (CA-11);
      - `clave`: `crypto.randomUUID()`, que se renueva con cualquier cambio de la venta;
      - `aPedido()`: el cuerpo del POST.
  - **Cómo se prueba:** todas las reglas anteriores; en `fecha.spec.ts`, `2026-12-22T01:00:00Z` da `2026-12-21`.
  - **Terminada cuando:** `npm test` está en verde.
  - **Resultado (2026-12-21):** `npm test` en verde (**193** tests de frontend en 33 archivos, +15: 3 en `fecha.spec.ts`, 3 en `ventas-api.spec.ts` y 9 en `venta-en-curso.spec.ts`). Sin diferencias con el plan.

- [x] **T06: Pantalla "Nueva venta".** 🧪 📱
  - **Archivos:** crea `features/admin/ventas/nueva/nueva.ts`, `nueva.html` y `nueva.spec.ts`. Toca `app.routes.ts` (`ventas/nueva`, lazy, con título "Nueva venta · Blest Clothes").
  - **Qué hacer** (plan: "Pantalla Nueva venta"):
    - buscador con `debounceTime(300)` y `switchMap` sobre `PrendasApi.listar`, como en `prendas/lista/lista.ts`, con los estados cargando, error y sin resultados. No filtrar por activas (RN-5);
    - al tocar una prenda, `PrendasApi.detalle` y sus combinaciones con `appChip` ("M · Negro · 3"). Sin stock, van con `tachado` y dicen "Sin stock";
    - tocar una combinación la agrega y limpia el buscador;
    - las líneas, con − y + de 44 px (con `aria-label`) y "Quitar";
    - total editable (`inputmode="numeric"`), chips de medio de pago (volver a tocar el elegido lo saca) y fecha con `max` en hoy;
    - "Confirmar venta": deshabilitado sin líneas, con un total inválido o mientras viaja el pedido. Si sale bien, `Avisos.mostrar('Venta registrada')` y navegar a `/admin/prendas`. La T07 lo cambia a `/admin/ventas`, que todavía no existe;
    - si falla, conservar todo. Un 4xx muestra `mensajeDeError`. Un error de conexión o 5xx muestra "No sabemos si la venta se registró. Volvé a tocar Confirmar: no se va a duplicar. Antes de cambiar algo, revisá la lista de ventas.".
  - **Cómo se prueba:** agregar desde el buscador, combinación sin stock, dos prendas, cuerpo del POST, un solo pedido con doble toque, 409 que conserva las líneas, reintento con la misma clave después de un error de red. A 360 px: sin scroll horizontal y usable con una mano.
  - **Terminada cuando:** se cumplen CA-2 a CA-13, CA-25 y CA-26 en la pantalla, con `npm test` y `npm run build` en verde.
  - **Resultado (2026-12-21):** `npm test` (**200** tests de frontend en 34 archivos, +7 en `nueva.spec.ts`) y `npm run build` en verde (chunk lazy `nueva`). Sin diferencias con el plan; prueba visual a 360 px se completa junto con el resto en la T09.

- [x] **T07: Lista, detalle, anular y navegación.** 🧪 📱
  - **Archivos:** crea `features/admin/ventas/lista/` y `features/admin/ventas/detalle/` (`.ts`, `.html` y `.spec.ts`). Toca `app.routes.ts`, `features/admin/layout/layout.html`, `features/admin/panel/panel.html`, `nueva.ts` y los tests afectados.
  - **Qué hacer:**
    - rutas `ventas` y `ventas/:id`, con `ventas/nueva` **antes** de `ventas/:id`;
    - lista: botón "Nueva venta", chips "Hoy", "Esta semana", "Este mes" y "Todas" (arranca en "Hoy"), el resumen del período ("3 ventas · $ 54.000"), tarjetas, "Ver más" y los estados cargando, error con "Reintentar" y vacío. Mismo patrón que `prendas/lista`. Las anuladas llevan la etiqueta "Anulada" y el total tachado;
    - detalle: los datos del CA-18. Si el total es distinto del subtotal, mostrar los dos. "Anular venta" (`variante="peligro"`), solo si no está anulada, con `window.confirm`: "¿Anular esta venta? El stock vuelve a las prendas y no se puede deshacer.";
    - barra de abajo con 4 columnas: Prendas · Ventas · Listas · Salir;
    - panel: "Registrar una venta" como acceso rápido;
    - `nueva.ts`: al confirmar, navegar a `/admin/ventas`.
  - **Cómo se prueba:** cambio de período, "Ver más", vacío, error y reintento, detalle, anular aceptando y cancelando la confirmación, 409 al anular. A 320 y 360 px: los 4 textos de la barra entran.
  - **Terminada cuando:** se cumplen CA-1 y CA-16 a CA-22 en la pantalla, con `npm test` y `npm run build` en verde.
  - **Resultado (2026-12-21):** `npm test` (**211** tests de frontend en 36 archivos, +11: 5 en `lista.spec.ts` y 6 en `detalle.spec.ts`) y `npm run build` en verde. Sin diferencias con el plan; prueba visual a 320/360 px queda para la T09.

- [x] **T08: Avisos para no descontar dos veces.** 🧪 📱
  - **Archivos:** toca `features/admin/prendas/editar/variantes/` (`variantes.ts`, `.html` y `.spec.ts`) y `features/admin/ventas/nueva/` (ídem).
  - **Qué hacer:**
    - en `variantes.ts`, dentro del `next` de `guardarStock`: si el stock nuevo es **menor** que el que había, guardar el anterior en un signal por id de variante. La fila muestra: "¿Fue una venta? Volvé a poner {anterior} y registrala en Ventas: el stock baja solo.", con un link a `/admin/ventas/nueva`. Desaparece al volver a escribir en esa fila (CA-27). Va con `role="status"` y colores de `alerta`, no de error;
    - en "Nueva venta", si la fecha es anterior a hoy: "Si ya bajaste el stock a mano por esta venta, volvé a subirlo antes de confirmar.".
  - **Cómo se prueba:** bajar muestra el aviso con el número anterior; subir, no; un error al guardar, tampoco; volver a escribir lo saca. En "Nueva venta", aparece con la fecha de ayer y no con la de hoy.
  - **Terminada cuando:** se cumple el CA-27, con `npm test` en verde.
  - **Resultado (2026-12-21):** `npm test` (**214** tests de frontend en 36 archivos, +3: 2 en `variantes.spec.ts` y 1 en `nueva.spec.ts`) y `npm run build` en verde. Sin diferencias con el plan; toda la implementación de código de la 005 (T01 a T08) está completa, falta solo la prueba manual a 360 px (T09).

## Cierre

- [x] **T09: Prueba manual a 360 px.** 📱
  - **Archivos:** solo documentación (`tasks.md` y `specs/roadmap.md`).
  - **Qué hacer:** con el backend y el frontend levantados (roadmap, "Para arrancar el entorno") y DevTools a 360 px, junto con el usuario:
    1. registrar una venta común y contar los toques (RN-9);
    2. registrar una con dos prendas, descuento y transferencia;
    3. cargar una con fecha de ayer y verla en "Esta semana" o "Este mes", pero no en "Hoy" (si ayer fue domingo, no entra en "Esta semana");
    4. vender la última unidad y verla sin stock en el catálogo público;
    5. con la red en "Offline", confirmar, volver a conectar y confirmar de nuevo: queda una sola venta;
    6. anular y ver que el stock vuelve;
    7. intentar borrar una prenda vendida y quitar una variante vendida;
    8. bajar un stock a mano y ver el aviso;
    9. revisar que no haya scroll horizontal y que los botones midan 44 px o más.
  - **Terminada cuando:** cada punto tiene su resultado anotado acá, y los hallazgos están resueltos o anotados.
  - **Resultado (2026-12-21):** probados por el usuario los 9 puntos en DevTools a 360 px (y barra a 320 px) con backend y frontend levantados contra Postgres local:
    1. Venta común: OK.
    2. Venta con dos prendas, descuento (total editado) y transferencia: OK.
    3. Venta con fecha de ayer, aviso de fecha anterior y filtros de período: OK.
    4. Venta de última unidad y reflejo sin stock en el catálogo público: OK.
    5. Corte de conexión ("Offline") + reintento tras reconectar sin duplicar venta ni descuento: OK.
    6. Anulación con confirmación, etiqueta "Anulada", total tachado, baja en resumen y reposición de stock: OK.
    7. Protección al intentar borrar prenda vendida y quitar variante vendida (incluso anulada): OK.
    8. Aviso amarillo en fila al bajar stock a mano con link a Nueva venta: OK.
    9. Mobile-first a 360 px (y 320 px): sin scroll horizontal y botones cómodos al tacto (≥ 44 px): OK. Sin hallazgos.

Después de la T09, Claude Code hace el `/code-review` de la feature completa y cierra la documentación antes del PR a `develop`.

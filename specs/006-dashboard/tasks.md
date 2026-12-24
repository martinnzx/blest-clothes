# Tasks 006: Dashboard y alertas de stock bajo

**Estado:** ✅ terminada (2026-12-22), [PR #17](https://github.com/martinnzx/blest-clothes/pull/17) mergeado en `develop` el 2026-12-22 · **Spec:** [`spec.md`](spec.md) · **Plan:** [`plan.md`](plan.md) · **Rama:** `feature/006-dashboard`

T01 a T07 las hace **Antigravity**, de a una, con el ciclo de `AGENTS.md` ("Si sos el implementador"):
1. preguntarle al usuario qué conceptos de la tarea no conoce, y explicarlos en el chat cuando dé el sí;
2. implementar solo esa tarea;
3. correr los tests;
4. tildarla y anotar el resultado debajo;
5. registrar en `MEMORY.md` las decisiones nuevas;
6. esperar la revisión del usuario.

La T08 la hace **Claude Code**. Commits solo cuando el usuario los pida. Antes de cada tarea, leer `backend/AGENTS.md` o `frontend/AGENTS.md`, según el lado.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

**Rutas:** en las tareas de backend (T01 y T02) son relativas a `backend/src/main/java/com/blest/`, y sus tests van en el mismo paquete dentro de `backend/src/test/java/com/blest/`. En las de frontend (T03 a T06) son relativas a `frontend/src/app/`.

**Tests:** backend, `cd backend && ./mvnw verify` (con Docker corriendo). Frontend, `cd frontend && npm test` y `npm run build`. Al empezar hay 278 y 240 en verde.

---

## Backend

- [x] **T01: Consultas de alertas y de más vendidas.** 💡 🧪
  - **Concepto:** agrupar, ordenar por una suma y cortar en la base (`GROUP BY`, `ORDER BY SUM(...)`, `Limit`), y por qué no se hace en Java.
  - **Archivos:** toca `catalogo/repository/VarianteRepository.java` y `ventas/repository/VentaRepository.java`. Tests: toca `ventas/repository/VentaRepositoryIntegrationTest.java`, que ya prueba los dos repositorios.
  - **Qué hacer** (las dos consultas están en el plan, "Consultas"):
    - `VarianteRepository.buscarConStockHasta(int maximo)`: devuelve `List<Variante>`, solo de prendas activas, con `@EntityGraph` de `prenda`, `talle` y `color`;
    - `VentaRepository.buscarMasVendidas(LocalDate desde, Limit limite)`: devuelve `List<PrendaMasVendida>`, una interfaz de proyección dentro del repositorio, como `UnidadesDeVenta`, con `getPrendaId()`, `getNombre()`, `isActiva()` y `getUnidades()`. `Limit` es `org.springframework.data.domain.Limit`. Si la proyección no resuelve `isActiva()`, usar `getActiva()`.
  - **Cómo se prueba:**
    - alertas: con stock 0, 1, 2 y 3, y `maximo` 2, trae las tres primeras; no trae las de una prenda inactiva; respeta el orden por nombre de prenda y por orden del talle; prenda, talle y color vienen en **una** consulta (con `Statistics` de Hibernate, que la clase ya usa);
    - más vendidas: suma dos variantes de la misma prenda y dos ventas distintas; ordena por unidades y desempata por nombre; respeta el límite; no cuenta una venta anulada ni una anterior a `desde`, y sí una del mismo día `desde`; una prenda renombrada sale una sola vez, con el nombre actual; una inactiva sale con `activa` en `false`.
  - **Terminada cuando:** las dos consultas pasan esos casos contra Postgres real, con `./mvnw verify` en verde.
  - **Resultado (2026-12-22):** implementadas `VarianteRepository.buscarConStockHasta(int)` y `VentaRepository.buscarMasVendidas(LocalDate, Limit)` con la proyección `PrendaMasVendida` (Spring Data resolvió `isActiva()` sin problemas). Sumados 2 tests de integración en `VentaRepositoryIntegrationTest`. `./mvnw verify`: 280 tests en verde (0 fallos). Sin diferencias con el plan.

- [x] **T02: `DashboardService` y el endpoint.** 🧪
  - **Archivos:** crea `dashboard/controller/DashboardController.java`, `dashboard/service/DashboardService.java` y, en `dashboard/dto/`, `DashboardResponse.java`, `AlertaStockResponse.java`, `VarianteEnAlertaResponse.java` y `MasVendidaResponse.java`. Tests: `dashboard/service/DashboardServiceTest.java` y `dashboard/controller/DashboardIntegrationTest.java`.
  - **Qué hacer:**
    - los DTOs son `record` con los campos exactos del JSON del plan ("Endpoint"). `hoy` y `mes` usan `ResumenVentasResponse`, de `ventas/dto`;
    - `DashboardService.obtener()`, `@Transactional(readOnly = true)`, con `VarianteRepository`, `VentaRepository`, `PrendaRepository` y `Clock` por constructor:
      1. calcular `ZonaNegocio.hoy(clock)` **una sola vez**, y de ahí `Periodo.HOY.desde(hoy)` y `Periodo.MES.desde(hoy)`;
      2. `buscarConStockHasta(CatalogoService.POCAS_UNIDADES)`: no crear otra constante con el 2;
      3. `resumirDesde` dos veces y `buscarMasVendidas(inicioDelMes, Limit.of(5))`;
      4. `buscarPortadas` **una vez**, con los ids de las alertas y de las más vendidas juntos y sin repetir. Sin ids, no llamarla. Si una prenda trae dos portadas, vale la primera (ver `PrendaListadoService`). La URL se arma con `FotoUrls.urlMiniatura`;
      5. agrupar las variantes por **id** de prenda en un `LinkedHashMap`, y después ordenar con un orden estable: primero las prendas con alguna variante de stock mayor que 0 (CA-5);
    - `GET /api/admin/dashboard` responde 200 con todo. No hace falta tocar `SecurityConfig`: `/api/admin/**` ya exige login.
  - **Cómo se prueba:**
    - `DashboardServiceTest` (Mockito y reloj fijo):
      - dos prendas con el mismo nombre salen separadas;
      - una prenda por agotarse va antes que una agotada, aunque su nombre venga después en el alfabeto, y una con variantes en 0 y en 1 va en el primer grupo;
      - sin alertas ni ventas, no se llama a `buscarPortadas`;
      - una prenda que está en alertas y en más vendidas se pide una sola vez en `buscarPortadas`, y su foto sale en las dos listas;
      - con el reloj en `2027-01-01T01:00:00Z` (22:00 del 31/12 en Argentina), se consulta desde el `2026-12-31` y desde el `2026-12-01`;
    - `DashboardIntegrationTest` (tomar `ConsultarVentasIntegrationTest` como modelo, con sus ayudantes de `JdbcTemplate`; ojo, que su `crearPrenda` crea prendas **inactivas**):
      - el JSON completo con una alerta, ventas y más vendidas;
      - una prenda activa sin variantes no aparece en las alertas;
      - `hoy` y `mes` coinciden con `/api/admin/ventas/resumen?periodo=hoy` y `?periodo=mes`, con una anulada en el medio;
      - después de anular con `POST /api/admin/ventas/{id}/anulacion`, la venta deja de contar (CA-14);
      - sin datos: `[]` en las dos listas y 0 en los resúmenes;
      - sin token, 401.
  - **Terminada cuando:** se cumplen CA-4, CA-5, CA-9, CA-11, CA-12, CA-14, CA-15 y CA-17 del lado del backend, con `./mvnw verify` en verde.
  - **Resultado (2026-12-22):** creados `DashboardController`, `DashboardService` y los 4 DTOs en `com.blest.dashboard`, más `DashboardServiceTest` (5 tests) y `DashboardIntegrationTest` (6 tests). `./mvnw verify`: 291 tests en verde (0 fallos). Sin diferencias con el plan.

## Frontend

- [x] **T03: El período de la lista de ventas, en la URL.** 🧪 📱
  - **Archivos:** toca `features/admin/ventas/lista/lista.ts` y `lista.spec.ts`. El `.html` no debería cambiar.
  - **Qué hacer** (plan, "Período en la URL"):
    - `periodo` deja de ser un `signal` que se escribe: sale de `ActivatedRoute.queryParamMap` con `toSignal` (`requireSync: true`). Si falta o no es uno de los cuatro de `PERIODOS`, vale `'hoy'`. El modelo es `features/catalogo/grilla/grilla.ts`;
    - `elegirPeriodo` navega con `router.navigate([], { relativeTo: this.route, queryParams: { periodo: valor }, replaceUrl: true })`;
    - el resto no cambia: `consulta` ya depende de `periodo()`, y de ahí salen la recarga y el descarte del "Ver más" viejo.
  - **Cómo se prueba:** los tests actuales siguen en verde, sin borrar ninguno. Nuevos: con `?periodo=mes` pide `mes` y marca ese chip; con `?periodo=cualquiera` pide `hoy`; tocar "Esta semana" deja `?periodo=semana` en la URL; navegar a la misma ruta sin parámetro vuelve a `hoy`. Si hace falta una ruta real, usar `RouterTestingHarness`, como en `grilla.spec.ts`.
  - **Terminada cuando:** `/admin/ventas?periodo=mes` abre filtrada, recargar la página conserva el período, y `npm test` y `npm run build` están en verde.
  - **Resultado (2026-12-22):** `periodo` pasó a leerse de `ActivatedRoute.queryParamMap` con `toSignal(..., { requireSync: true })` y `elegirPeriodo` actualiza la URL con `replaceUrl: true`. Adaptados los tests de `lista.spec.ts` a `RouterTestingHarness` y sumados los 3 nuevos casos de URL. `npm test`: 243 tests en verde; `npm run build`: verde. Sin diferencias con el plan.

- [x] **T04: El inicio, con sus estados y las ventas.** 💡 🧪 📱
  - **Conceptos:** `visibilitychange` y por qué el celular deja la página dormida; por qué el error se atrapa **adentro** del `switchMap`.
  - **Archivos:** crea `features/admin/panel/dashboard-api.ts`. Toca `features/admin/panel/panel.ts`, `panel.html` y `panel.spec.ts`. **Borra** `features/admin/admin-api.ts`, que solo lo usa el panel.
  - **Qué hacer:**
    - `DashboardApi` (`@Service()`): `obtener()` hace `GET /api/admin/dashboard` con `timeout(ESPERA_MAXIMA)`, importada de `ventas-api.ts`. Los tipos `Dashboard`, `AlertaStock`, `VarianteEnAlerta` y `MasVendida` salen del JSON del plan; para `hoy` y `mes`, `ResumenVentas` de `ventas-api.ts`;
    - `Panel`: los signals `datos` (`Dashboard | null`), `cargando` y `error`, con los estados de la tabla del plan ("Estados de la pantalla"). Un pedido nuevo **no borra** `datos`;
    - se piden los datos al crear el componente, cuando `document` pasa a visible, cuando cambia `VentasApi.cambios()` y con "Reintentar". Todo entra en **un solo** `switchMap`, con el `catchError` adentro, y se limpia con `takeUntilDestroyed`. Al entrar tiene que salir **un** pedido, no dos;
    - la pantalla: título "Inicio" (sin el email), "Registrar una venta" arriba y "Cargar una prenda" (`variante="secundario"`) al final, las dos **fuera** de los estados. Se quita "Ver mis prendas";
    - la sección de ventas: dos tarjetas que son enlaces, "Hoy" y "Este mes", con el total (`formatearPrecio`) y "1 venta" o "N ventas". Van a `/admin/ventas` con `[queryParams]="{ periodo: 'hoy' }"` o `'mes'`. Una columna, y dos desde `sm:`;
    - las alertas y las más vendidas quedan para la T05: no dejar textos de relleno.
  - **Cómo se prueba:** en `panel.spec.ts`, que se reescribe porque el pedido a `/api/admin/me` ya no existe:
    - cada fila de la tabla de estados;
    - si falla sin datos, no aparece "$ 0" en ningún lado;
    - al volver a ser visible, pide de nuevo y mientras tanto se siguen viendo los números viejos. Para simularlo: reemplazar `document.visibilityState` con `vi.spyOn(document, 'visibilityState', 'get')` y disparar el evento `visibilitychange`. Al pasar a oculta, no pide nada;
    - si falla la recarga, quedan los datos con el aviso, y "Reintentar" funciona;
    - dos recargas seguidas: el primer pedido queda cancelado;
    - una venta que termina con el inicio abierto lo recarga (como en `ventas/lista/lista.spec.ts`);
    - al destruir el componente, `visibilitychange` ya no pide nada;
    - los dos botones se ven cargando, con error y con datos.
  - **Terminada cuando:** se cumplen CA-11 a CA-13 y CA-19 a CA-25 en la pantalla, con `npm test` y `npm run build` en verde.
  - **Resultado (2026-12-22):** creado `DashboardApi` con `timeout(ESPERA_MAXIMA)`, borrado `AdminApi`, actualizado `Panel` con un solo `switchMap` (`of`, `Subject`, `visibilitychange`, `VentasApi.cambios()` con `skip(1)`), estados sin borrar datos previos y tarjetas "Hoy" y "Este mes" con enlaces a `/admin/ventas?periodo=…`. Reescrito `panel.spec.ts` (8 tests). `npm test`: 249 tests en verde; `npm run build`: verde. Sin diferencias con el plan.

- [x] **T05: Alertas de stock y más vendidas.** 🧪 📱
  - **Archivos:** crea `shared/ui/miniatura.ts` y `miniatura.spec.ts`, y `features/admin/panel/alertas/` (`alertas.ts`, `.html` y `.spec.ts`). Toca `panel.ts`, `panel.html` y `panel.spec.ts`.
  - **Qué hacer:**
    - `<app-miniatura [url]>`: la foto cuadrada de 80 px, o "Sin foto" si `url` es `null`. Copiar el aspecto y los atributos (`width`, `height`, `loading="lazy"`, `alt=""`) de `prendas/lista/lista.html`. No cambiar esa pantalla ni `ventas/nueva`;
    - `<app-alertas [alertas]>`, con el título "Stock bajo" y la cantidad ("1 prenda" o "N prendas"):
      - cada alerta es un enlace a `/admin/prendas/:id` con la miniatura, el nombre y una línea por variante: "S · Negro: agotado", "S · Negro: queda 1" o "S · Negro: quedan 2". Agotado en color `error` y las otras en `alerta`;
      - se ven las primeras 5. Con más de 5, el botón "Ver todas (N)" muestra el resto y desaparece. Si llegan datos nuevos con la lista abierta, sigue abierta;
      - sin alertas: "No hay nada para reponer.";
      - respetar el orden que manda el backend: no reordenar;
    - en `panel.html`, "Más vendidas del mes": una lista `<ol>` de enlaces a `/admin/prendas/:id`, con la miniatura, el nombre, "1 unidad" o "N unidades" y la etiqueta "Inactiva" si corresponde (el aspecto de `prendas/lista`). Sin ventas: "Todavía no hay ventas este mes.";
    - el orden final es el del CA-1: registrar, alertas, ventas, más vendidas, cargar una prenda. Las tres secciones del medio se ven solo si hay `datos`.
  - **Cómo se prueba:** `alertas.spec.ts`: los tres textos, 5 exactas sin botón, 6 con "Ver todas (6)", la lista que sigue abierta al cambiar los datos, el enlace y la lista vacía. `panel.spec.ts`: las más vendidas en orden, "Inactiva", el singular, el mensaje sin ventas y el orden de las secciones; si falla sin datos, no aparece "No hay nada para reponer". `miniatura.spec.ts`: con y sin foto.
  - **Terminada cuando:** se cumplen CA-1, CA-4 a CA-8, CA-10 y CA-14 a CA-18 en la pantalla, con `npm test` y `npm run build` en verde.
  - **Resultado (2026-12-22):** creados `<app-miniatura>` (`miniatura.ts`, 2 tests) y `<app-alertas>` (`alertas.ts`/`.html`, 4 tests), e integrados junto con "Más vendidas del mes" en `Panel` en el orden del CA-1 (+2 tests en `panel.spec.ts`). `npm test`: 257 tests en verde; `npm run build`: verde. Sin diferencias con el plan.

- [x] **T06: "Inicio" en la barra de abajo.** 🧪 📱
  - **Archivos:** toca `features/admin/layout/layout.html`, `layout.ts` (el comentario que describe la barra) y `layout.spec.ts`.
  - **Qué hacer:** `grid-cols-5`, con "Inicio" primero: un enlace a `/admin`, igual a los otros, más `[routerLinkActiveOptions]="{ exact: true }"`. Orden: Inicio · Prendas · Ventas · Listas · Salir.
  - **Cómo se prueba:** los cinco textos en orden; en `/admin`, "Inicio" tiene `aria-current="page"`; en `/admin/prendas`, solo "Prendas" lo tiene; con `/admin/ventas?periodo=mes`, "Ventas" sigue marcada. A 320 y 360 px: los textos entran sin cortarse y no hay scroll horizontal.
  - **Terminada cuando:** se cumplen CA-2 y CA-3, con `npm test` y `npm run build` en verde.
  - **Resultado (2026-12-22):** barra actualizada a `grid-cols-5` con "Inicio" (`/admin`, `exact: true`) primero, comentario de `layout.ts` actualizado y `layout.spec.ts` ampliado a 6 tests (verificando `/admin`, `/admin/prendas` y `/admin/ventas?periodo=mes`). `npm test`: 259 tests en verde; `npm run build`: verde. La verificación visual a 320 y 360 px queda en la prueba manual (T07). Sin diferencias con el plan.

## Cierre

- [x] **T07: Prueba manual a 360 y 320 px.** 📱
  - **Archivos:** solo documentación (`tasks.md` y `specs/roadmap.md`).
  - **Qué hacer:** con el backend y el frontend levantados (roadmap, "Para arrancar el entorno") y DevTools a 360 px, junto con el usuario:
    1. entrar al panel y comparar las alertas con el stock real de las prendas;
    2. tocar una alerta, reponer a 3, volver con "Inicio" y ver que esa variante ya no está;
    3. desactivar una prenda en alerta y ver que desaparece;
    4. registrar una venta y ver cómo cambian "Hoy", "Este mes" y las más vendidas; anularla y ver que vuelven;
    5. tocar "Hoy" y "Este mes" y ver que Ventas abre con ese período y los mismos números; recargar la página y ver que se conserva;
    6. en "Offline": recargar los datos desde otra pestaña y volver, para ver los datos viejos con el aviso; volver a conectar y tocar "Reintentar";
    7. con el backend apagado, entrar al inicio: el error, sin ceros, y los dos botones funcionando;
    8. la barra a 320 px, sin scroll horizontal en ninguna pantalla del panel, y botones de 44 px o más;
    9. en un celular real (`npm start -- --host 0.0.0.0`): dejar el inicio abierto, ir a WhatsApp, volver y ver que se actualiza. De paso, probar "Nueva venta", pendiente de la 005.
  - **Terminada cuando:** cada punto tiene su resultado anotado acá, y los hallazgos están resueltos o anotados.
  - **Resultado (2026-12-22):** probados los 9 puntos en DevTools (360 y 320 px) y en celular real (`192.168.18.8:4200`), incluyendo "Nueva venta" pendiente de la 005:
    - Puntos 1 a 6, 8 y 9: ✅ todos correctos (alertas vs. stock real, reposición a 3, desactivación, alta y anulación de venta, filtros de Ventas en la URL y tras F5, modo Offline conservando datos con aviso y "Reintentar", barra de 5 botones a 320 px sin scroll horizontal, recarga con `visibilitychange` al volver de WhatsApp en celular real y flujo completo de "Nueva venta").
    - Punto 7 y hallazgos resueltos a pedido del usuario:
      1. En celular real, el `<input type="date">` de "Nueva venta" desbordaba su contenedor: corregido en `shared/ui/entrada.ts`, `shared/ui/campo.ts` (`min-w-0 max-w-full`) y `styles.css` (`appearance: none` y `box-sizing: border-box` para `input[type='date']`), verificado nuevamente en el celular real (✅).
      2. Con el backend apagado, en `/admin/prendas/nueva` la carga de categorías fallaba en silencio dejando el desplegable vacío: agregado manejo de error con aviso y botón "Reintentar" en `prendas/editar/editar.ts` y `.html` (+1 test en `editar.spec.ts`), manteniendo el botón "Crear prenda" habilitado por UX de formularios.
    - `npm test`: 260 tests en verde; `npm run build`: verde.

- [x] **T08: Code review y cierre** (Claude Code).
  - **Archivos:** los que toquen los hallazgos, y la documentación.
  - **Qué hacer:** `/code-review` de la feature completa; resolver los hallazgos con el usuario; actualizar `tasks.md`, `specs/roadmap.md`, `MEMORY.md` y la memoria de Claude Code, y abrir el PR a `develop` cuando el usuario lo pida. `frontend/AGENTS.md` nombra a `AdminApi`, que se borra en la T04, y no menciona `<app-miniatura>`: proponerle al usuario el cambio, porque ese archivo no se edita sin su pedido.
  - **Terminada cuando:** se cumple la definición de terminado de la constitution §6.
  - **Resultado (2026-12-22):** `/code-review` de la feature completa, incluidos los dos arreglos de la T07: 1 hallazgo importante. Se sumaron 3 menores de la lectura del código. Los cuatro, corregidos:
    1. **Alerta vieja después de reponer (CA-8, importante; venía del plan).** El stock se guarda al salir del campo: al tocar "Inicio" enseguida, el inicio podía leer antes que el guardado, y nada lo recargaba. Ahora `PrendasApi` tiene `cambios`, igual que `VentasApi`, y el inicio se recarga cuando termina cualquier cambio de una prenda.
    2. **El aviso de datos viejos desaparecía al tocar "Reintentar"**, con los datos todavía viejos. Ahora sigue hasta que llega la respuesta, con el botón en "Actualizando…".
    3. **Al reintentar las categorías en "Nueva prenda", el desplegable aparecía vacío.** Ahora dice "Cargando categorías…", también en la primera carga.
    4. **Formato:** Prettier en los archivos de la 006 que no lo cumplían. `styles.css` ya venía sin formatear y no se tocó.
    - `frontend/AGENTS.md` actualizado con el sí del usuario: `DashboardApi` en lugar de `AdminApi`, y `<app-miniatura>`.
    - Tests: 291 de backend y **263** de frontend (+3), y `npm run build`, en verde. Las correcciones 1 a 3 están cubiertas por tests, pero no se volvieron a probar en el celular.

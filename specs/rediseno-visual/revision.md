# Revisión del código: Rediseño visual

Guía para revisar la feature antes del PR a `develop`. Alcanza con este archivo y los que nombra: no hace falta ningún chat anterior.

## Estado (2026-12-23)
- [PR #18](https://github.com/martinnzx/blest-clothes/pull/18) mergeado a `develop` el 2026-12-23, con el CI en verde. Esta guía queda como registro.
- Todo lo escribió **Claude Code** (excepción pedida por el usuario; ver "Roles" en `AGENTS.md`). Por eso conviene que la mire también **Antigravity**.
- Tests en verde: 401 de frontend y 299 de backend (el backend no cambió desde la T06). El build compila.
- La prueba manual está terminada, en un iPhone 13 y en la compu. **No se probó en un Android de verdad.**
- Ya hubo un `/code-review` de la feature completa, con 3 hallazgos corregidos (T17, en `tasks.md`). Lo que cambió después se revisó en los dos turnos de abajo.
- **La revisión está terminada (2026-12-23):** 13 hallazgos entre los dos turnos, ninguno grave. El usuario aprobó corregir 8 y descartar 5. Los 8 están corregidos, con 13 tests nuevos.
- Falta volver a probar "Buscar" en el iPhone, porque cambió ese código. Se mergeó antes de esa prueba: es lo primero de la próxima sesión (roadmap).

## Quién revisa qué
Por turnos, nunca los dos a la vez:

| Turno | Quién | Qué | Cómo ver los cambios |
|---|---|---|---|
| 1 | **Antigravity** | La feature completa | `git diff develop...HEAD -- backend/src frontend/src` |
| 2 | **Claude Code**, en una sesión nueva | Los arreglos de la prueba manual, y los que salgan del turno 1 | `git diff f50ed52..HEAD -- frontend/src` |

La feature completa son unos 125 archivos de frontend y 23 de backend. Conviene ir por partes: backend, `shared/`, catálogo y panel.

## Reglas para el que revisa
1. Leer antes `AGENTS.md`, `specs/constitution.md`, `backend/AGENTS.md`, `frontend/AGENTS.md`, y `spec.md` y `plan.md` de esta carpeta. Las decisiones ya tomadas están en `MEMORY.md` (2026-12-22): no se rediscuten sin un motivo nuevo.
2. **Revisar no es arreglar:** no se cambia código ni se hacen commits. Los hallazgos se anotan abajo.
3. Cada hallazgo se comprueba en el código antes de anotarlo, con un caso concreto: qué hace la persona y qué sale mal. Sin ese caso, no va.
4. El usuario decide qué se corrige. Los arreglos los hace Claude Code, cada uno con su test, salvo que el usuario diga otra cosa.

## Dónde mirar con más cuidado
**Lo nuevo, que nadie revisó** (desde `f50ed52`):
- **`shared/ui/atras-cierra-hoja.ts`:** con una hoja abierta, el Atrás la cierra y no cambia de pantalla. Usa `canceledNavigationResolution: 'computed'`, que vale para toda la app (`app.config.ts`). ¿Hay algún camino que deje la URL distinta de la pantalla, el historial corrido o el scroll perdido?
- **`shared/ui/confirmacion.ts`:** cambió cuándo una pregunta se contesta sola con "no". ¿Puede quedar una abierta en otra pantalla, o confirmarse algo que no se tocó?
- **`admin/layout/volver-a-lista.ts`:** la flecha es el Atrás del navegador si se entró desde la lista. ¿Puede sacar a la dueña del panel, o llevarla a otra pantalla?
- **`shared/ui/teclado.ts`:** esconde la barra y el botón fijo si lo que se ve de la página se achica más de 120 px. ¿Puede quedar escondida sin teclado? Mirar sobre todo Android.
- **`catalogo/buscador.ts`:** un campo provisorio toma el foco para que el iPhone abra el teclado. ¿Puede quedar en la página?

**Lo más delicado de lo anterior:**
- **El stock que se guarda solo** (`admin/prendas/editar/variantes/`): no se puede perder, duplicar ni pisar una venta.
- **"Nueva venta"** (`admin/ventas/nueva/`): cortar la conexión, recargar, volver con el Atrás o tocar dos veces no puede registrar la venta dos veces.
- **Backend:** `GET /api/public/inicio` y las tarjetas del catálogo no pueden mostrar prendas inactivas ni el número de stock (RN-4). Los tres tamaños de cada foto se guardan y se borran juntos.

## Ya se sabe: no anotarlo
- La portada es provisoria, una imagen lisa (`public/portada.svg`). La foto definitiva la carga el usuario más adelante.
- Los pedidos sobre ventas (número, motivo de anulación, devoluciones) van en la 009 (`specs/roadmap.md`).
- `styles.css` no cumple con Prettier desde antes de esta etapa.
- Tres tests del panel esperan 350 ms a algo que tarda 300, y pueden fallar con la compu muy cargada (`prendas/lista/lista.spec.ts` y dos en `ventas/nueva/nueva.spec.ts`). Está en los pendientes chicos del roadmap.
- `impeccable detect` marca el fondo crema y la cursiva de Bodoni: son del diseño aprobado.

## Cómo probar
- Backend: `cd backend && ./mvnw verify` (necesita Docker).
- Frontend: `cd frontend && npm test -- --watch=false` y `npm run build`.
- Para verla andando, "Para arrancar el entorno", en `specs/roadmap.md`.

## Hallazgos
Un renglón por hallazgo, del más grave al más leve. Gravedad: **alta** (pierde datos, cobra mal o deja algo inusable), **media** (falla visible con salida) o **baja**. Estado: pendiente, corregido o descartado, con el motivo.

### Turno 1: Antigravity
Revisada la feature completa el 2026-12-23 (`develop...HEAD`: backend, `app/`, `shared/`, catálogo y panel; 388 tests de frontend en verde). Sin hallazgos en el backend (`GET /api/public/inicio`, fotos en 3 tamaños y fotos en el detalle de ventas), en `Confirmacion` ni en la idempotencia de "Nueva venta".

| # | Gravedad | Archivo y línea | Qué pasa, con un caso concreto | Estado |
|---|---|---|---|---|
| 1 | **media** | `frontend/src/app/app.routes.ts:30` | En `path: 'admin'`, `canActivate: [authGuard]` corre antes que `canActivateChild: [atrasCierraHoja, authGuard]`. Si la dueña estuvo en `/admin`, pasó a `/prendas` en la misma pestaña, venció la sesión (o cerró sesión en otra pestaña), abre la hoja de **"Filtrar"** y aprieta el **Atrás** del celular (que apunta a `/admin`), `authGuard` redirige a `/admin/login?expirada=1` con una navegación `imperative` y `atrasCierraHoja` en `admin/login` la deja pasar: en vez de cerrar solo la hoja y seguir en `/prendas` (CA-55), la saca del catálogo y la lleva al login. | descartado: no puede pasar (ver la comprobación) |
| 2 | **media** | `frontend/src/app/features/catalogo/buscador.ts:17-56` | El `<input>` provisorio solo se saca en `atender()` o en su `blur`, y `pendiente` solo se limpia en `atender()`. Si la clienta toca **"Buscar"** desde `/` o `/prendas/:id` y la navegación a `/prendas` falla (por ejemplo se corta la señal justo al bajar el chunk lazy del catálogo), el `<input>` invisible queda en el `<body>` y enfocado (lo que escriba va ahí y queda en el recorrido con Tab / lectores de pantalla). Además, si con señal lenta cierra el teclado (`blur` sí lo saca) o vuelve atrás antes de que cargue `/prendas`, `pendiente` sigue en `true`: más tarde, al entrar al catálogo por otro camino (tocando **"Vestidos"** o **"Catálogo"**), el buscador toma el foco solo. | corregido |
| 3 | **media** | `frontend/src/app/shared/ui/teclado.ts:20-27` | `Teclado` compara `documentElement.clientHeight` con `visualViewport.height * scale`, pero solo escucha `visualViewport.resize` y no `window.resize`. En Android Chrome, al deslizar para que vuelvan las barras del navegador (dirección + barra inferior o banner de búsqueda/traducción) o al girar el celular, primero puede achicarse `visualViewport.height` (dispara `visualViewport.resize` mientras `clientHeight` todavía tiene el alto anterior; si la diferencia supera 120 px, `abierto` pasa a `true`) y recién al soltar el dedo o completar el giro Chrome actualiza `clientHeight` y dispara `window.resize` sin otro `visualViewport.resize`: la barra de abajo y los botones fijos ("Crear prenda", "Confirmar venta") quedan escondidos sin teclado abierto hasta que otro evento cambie `visualViewport`. | descartado: no se pudo reproducir; se mira cuando haya un Android |
| 4 | **media** | `frontend/src/app/features/admin/layout/volver-a-lista.ts:45-53` | `VolverA` pone `volviendo = true` al primer toque y nunca lo reinicia si la navegación no destruye la directiva. Si la dueña abre `/admin/prendas/:id` o `/admin/ventas/:id` directo desde un link o tras recargar (sin haber bajado todavía el chunk lazy de la lista), se queda un momento sin señal y toca la flecha para volver (o "Volver a Prendas" / "Volver a Ventas"), la navegación falla y la pantalla sigue abierta; cuando vuelve la conexión, la flecha y el botón quedan sin responder hasta recargar o salir por la barra. | corregido |
| 5 | **baja** | `frontend/src/app/features/admin/prendas/editar/editar.ts:202-214`, `variantes/variantes.ts:244-246` | Al confirmar **"Borrar prenda"**, `editar.ts` llama a `this.stock()?.esperar()`, que cancela los relojes de 1,5 s del autoguardado de stock (y borra `otraVez`). Si la prenda inactiva tiene ventas y el backend rechaza el borrado con 409 (o falla la conexión), el reloj nunca se reactiva: un cambio recién hecho con `+` o `−` deja de guardarse solo mientras la dueña siga en esa pantalla (al salir o bloquear el celular sí lo manda `guardarTodo()`). | descartado: hay que hacerlo en menos de 1,5 segundos, y el cambio se manda al salir |
| 6 | **baja** | `frontend/src/app/features/admin/prendas/editar/variantes/variantes.ts:220-237` | Cuando un talle da 409 por una venta concurrente, `traerStockActual()` pide `GET /api/admin/prendas/:id` y, al volver, reemplaza la lista entera manteniendo solo los talles que sigan en `escritos` o `guardando`. Si mientras ese `GET` viaja con señal lenta la dueña agrega un talle nuevo (el formulario sigue habilitado) o termina de guardarse el stock de otro talle M, la respuesta del `GET` anterior hace desaparecer el talle recién agregado o devuelve M al número viejo en pantalla hasta recargar (la base no se pisa porque el 409 del backend la protege). | corregido |
| 7 | **baja** | `frontend/src/app/features/admin/prendas/editar/variantes/variantes.ts:100-101` | `listas.talles()` y `listas.colores()` se suscriben sin manejar `error`. Si la prenda carga pero falla uno de esos pedidos por mala señal, queda un error sin capturar y los selectores de "Agregar talle y color" aparecen vacíos (solo "Agregar uno nuevo"), sin mensaje ni botón "Reintentar" (a diferencia de las categorías en `editar.ts:122`, CA-58). | corregido |

### Turno 2: Claude Code
Revisados los arreglos de la prueba manual el 2026-12-23 (`f50ed52..HEAD`). Del 1 al 5 se reprodujeron con un test temporal, que no quedó en el repo; el 6 sale de leer el código. No se volvió a correr la suite completa.

| # | Gravedad | Archivo y línea | Qué pasa, con un caso concreto | Estado |
|---|---|---|---|---|
| 1 | **media** | `frontend/src/app/features/admin/prendas/editar/editar.ts:208` y `:266` | Al terminar de borrar una prenda se vuelve a la lista **aunque la dueña ya esté en otra pantalla**. Con mala señal confirma "Borrar", toca Ventas, después "Nueva venta" y empieza a cargarla: cuando llega la respuesta del borrado, la app hace un Atrás, la saca de la venta y se pierde lo cargado. Al crear una prenda pasa algo parecido: la lleva a la prenda nueva (visto en el código). Ya pasaba antes del rediseño, con otro destino. | corregido |
| 2 | **baja** | `frontend/src/app/features/admin/layout/volver-a-lista.ts:28` | Confirma "Borrar prenda" y, mientras se borra, toca el tacho de un talle o de una foto. Cuando el borrado termina, el Atrás del código solo cierra esa hoja (`atrasCierraHoja` no lo distingue del Atrás del celular): queda en la prenda ya borrada, con el botón trabado en "Borrando…" hasta que salga. | corregido |
| 3 | **baja** | `frontend/src/app/shared/ui/confirmacion.ts:54-61` | Con mala señal toca "Ventas" y, mientras baja esa pantalla, toca "Borrar" o "Salir". La pantalla cambia y **la pregunta queda abierta arriba de Ventas**; si dice que sí, se hace. Al terminar un cambio de pantalla solo se cierra si fue con el Atrás. Ya pasaba antes de estos arreglos. | corregido |
| 4 | **baja** | `frontend/src/app/features/catalogo/buscador.ts:22-39` | En el inicio, con señal lenta, toca "Buscar": el teclado se abre en el acto y escribe "vest" antes de que abra el catálogo. Esas letras van al campo provisorio y **se pierden**: el buscador aparece vacío. | corregido |
| 5 | **baja** | `frontend/src/app/shared/ui/atras-cierra-hoja.ts:43` | Inicio → "Vestidos" → "Catálogo" en la barra → pestaña "Vestidos" → "Filtrar" → Atrás. Las dos últimas direcciones del historial son iguales, y Angular no llama al guard: la hoja sigue abierta. El segundo Atrás la cierra. | descartado: recorrido muy puntual, y el segundo Atrás la cierra |
| 6 | **baja** | `frontend/src/app/shared/ui/atras-cierra-hoja.ts:43` | Si el catálogo filtrado es lo primero que se abrió de Blest, tocando un link en otra página, abre "Filtrar" y usa el Atrás: vuelve a esa otra página, no cierra solo la hoja (CA-55). El guard solo ve los cambios de pantalla de adentro de la app. | descartado: obligaría a agregar pasos falsos al historial |

**Sin hallazgos** en `appVolverA` como flecha (el paso anterior es siempre la lista), en `Teclado` y en la portada.

#### Comprobación de los hallazgos del turno 1
| # | Resultado | Propuesta |
|---|---|---|
| 1 | **No puede pasar.** No hay ningún link entre el panel y el catálogo: se pasa de uno a otro escribiendo la dirección, y eso recarga la app. Ahí el Atrás no llega al guard. | descartar |
| 2 | Confirmado, las dos partes. Es **baja**: hace falta que falle la descarga o que se arrepienta mientras carga. | corregir, junto con el 4 del turno 2 |
| 3 | **No se pudo reproducir.** Al girar la pantalla en Chrome (emulado), el aviso llega con las dos medidas ya actualizadas. Falta un Android de verdad. | descartar, y mirarlo cuando haya un Android |
| 4 | Confirmado. Es **baja**: hay que perder la señal justo al volver, y la barra de abajo sigue andando. | corregir |
| 5 | Es así en el código, pero hay que cambiar el stock y confirmar el borrado en menos de 1,5 segundos. El cambio queda a la vista, con su "Guardar", y se manda al salir. | descartar |
| 6 | Confirmado en el código. El stock guardado no se pisa: solo se ve mal hasta recargar. | corregir |
| 7 | Confirmado en el código. Viene de la 002. | corregir |

### Cómo se corrigieron
| Hallazgo | Arreglo |
|---|---|
| Turno 2, 1 | Si la dueña ya está en otra pantalla, borrar o crear una prenda solo avisa ("Prenda borrada", "Prenda creada") y no la mueve (`editar.ts`). |
| Turno 2, 2 | Volver a la lista desde el código cierra antes la hoja que haya abierta (`VolverALista.ir`). |
| Turno 2, 3 | Una pregunta se contesta con "no" al terminar cualquier cambio de pantalla, no solo con el Atrás (`confirmacion.ts`). |
| Turno 2, 4 | Lo escrito en el campo provisorio pasa al buscador y se busca (`buscador.ts`, `grilla.ts`). |
| Turno 1, 2 | Si el catálogo no se abre, el pedido de "Buscar" se olvida y el campo provisorio se saca (`buscador.ts`). |
| Turno 1, 4 | Si no se pudo volver, la flecha se puede tocar de nuevo (`VolverA`). |
| Turno 1, 6 | Lo que se agregó, se quitó o se guardó mientras se traía el stock actual queda como está (`variantes.ts`). |
| Turno 1, 7 | Mensaje y "Reintentar" si no cargan los talles o los colores (`variantes.html`). |

Sin los arreglos, 12 de los 13 tests nuevos fallan; el otro cuida que "Buscar" siga andando si reemplaza a otro cambio de pantalla. "Buscar" con señal lenta y sin señal se probó además en Chrome, con el build y datos simulados.

## Qué pedirle a cada uno
**A Antigravity:**
> Leé `specs/rediseno-visual/revision.md` y hacé el turno 1: revisá la feature completa. No cambies código: anotá los hallazgos en ese archivo y contame un resumen.

**A Claude Code, en una sesión nueva:**
> Leé `specs/rediseno-visual/revision.md` y hacé el turno 2. Después mostrame juntos los hallazgos de los dos turnos y decidimos qué corregir.

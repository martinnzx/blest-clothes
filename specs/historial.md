# Historial de decisiones

**No es la fuente de lo que vale hoy: eso está en `MEMORY.md`.** Acá queda el registro completo hasta el 2026-12-28, en orden de fecha aproximado, con lo descartado y lo que después cambió. Las menciones de documentos viejos a "`MEMORY.md` (fecha)" se buscan acá.

Cuando una decisión de `MEMORY.md` se reemplaza, la anterior se copia arriba de todo, con la fecha y el motivo del cambio.

---

## 2026-12-22: Implementación del rediseño visual

- **En esta feature no se explican los conceptos antes de cada tarea.** Claude Code implementa directo, y al terminar cada una da un resumen breve y hace el commit. Es una excepción: la regla de `AGENTS.md` sigue para las demás features.
  *Motivo:* lo pidió el usuario al empezar la T01.
- **La sombra de la portada es más oscura que la del lienzo** (T01).
  *Motivo:* el título blanco sobre una foto muy clara daba 1,65:1, y la spec pide 3:1 (CA-3). Ahora da 3,6:1 aunque la foto sea blanca.
- **Las sombras para el texto sobre fotos incluyen su padding de arriba** (`sombra-portada` y `sombra-categoria`, en `styles.css`).
  *Motivo:* así el texto siempre arranca donde la sombra ya alcanza, aunque el título ocupe más renglones.
- **Los botones de ancho completo miden 52 px de alto.**
  *Motivo:* el lienzo usa 48, 52 y 54 según la pantalla; una sola medida evita sumar variantes que casi no se distinguen.

- **La página reserva siempre el lugar de la barra de scroll** (`scrollbar-gutter: stable`, T02).
  *Motivo:* al abrir una hoja se bloquea el scroll de atrás, y en la computadora la barra desaparecía y corría todo. En el celular no cambia nada.
- **Si se cambia de pantalla o entra otra pregunta con una confirmación abierta, la respuesta es "no"** (T02).
  *Motivo:* nunca se borra ni se anula algo sin que la dueña lo haya tocado.

- **El título de cada pantalla es su `h1`, y el logo pasó a ser un link al inicio** (T03, 2026-12-23).
  *Motivo:* antes el `h1` era el logo, igual en toda la app: un lector de pantalla no podía saber en qué pantalla estaba.

- **Las fotos que ya estaban en la carpeta local se copiaron a mano como medianas** (T04, 2026-12-23). El comando está en `tasks.md`.
  *Motivo:* todavía no hay deploy, así que no hacía falta un proceso de migración. Las fotos nuevas ya se guardan en los tres tamaños.
- **La foto de una línea de venta es la que la prenda tiene hoy, no la del día de la venta** (T06).
  *Motivo:* la foto solo ayuda a reconocer la prenda. El nombre, el talle, el color y el precio sí quedan como estaban al vender.

- **La portada provisoria es `public/portada.svg`, una imagen lisa bordó** (T07). Los textos, la imagen y la categoría están en `features/catalogo/portada.ts`.
  *Motivo:* la foto definitiva la tiene que confirmar la dueña. Para cambiarla alcanza con ese archivo.
- **"Volver", en una prenda, se decide por lo que la tarjeta anotó en el historial** (`DESDE_UNA_TARJETA`, T09).
  *Motivo:* es un dato de cada entrada del historial, así que sigue siendo cierto al recargar o al ir y volver con los botones del navegador. La memoria anterior podía sacar a la clienta del sitio.
- **Al filtrar, el catálogo no vuelve arriba** (T10). En la computadora los filtros se aplican en el momento, desde una columna a la izquierda.
  *Motivo:* si la página saltara con cada toque, se perderían de vista los colores que se están eligiendo.

Etapa 7, el cierre (2026-12-23):

- **"Salir" y la flecha para volver se quedan, y la sesión sigue durando 8 horas.** Lo decidió el usuario.
  *Motivo:* "Salir" sirve en un celular ajeno o prestado, y la flecha, en el iPhone, que no tiene botón Atrás. Se evaluó una sesión de 30 días, para no pedir la contraseña casi todos los días, y se descartó.
- **Antes del PR, el código lo revisan Antigravity y Claude Code, por turnos** (`specs/rediseno-visual/revision.md`). El que revisa anota y no corrige.
  *Motivo:* esta feature la escribió y la revisó el mismo agente. Lo pidió el usuario.
- **De los 13 hallazgos de esa revisión se corrigen 8 y se descartan 5.** Lo aprobó el usuario; el detalle está en `revision.md`.
  *Motivo:* de los descartados, uno no puede pasar, otro no se pudo reproducir y los demás piden un recorrido muy puntual o un arreglo peor que la falla.
- **Lo que termina cuando la dueña ya está en otra pantalla avisa, pero no la mueve de ahí** (borrar o crear una prenda; "Nueva venta" ya lo hacía).
  *Motivo:* con mala señal, el borrado podía sacarla de una venta a medio cargar, y se perdía.
- **La foto definitiva de la portada se carga después** y deja de ser condición para terminar el rediseño.
  *Motivo:* decisión del usuario. Tiene que estar antes del deploy.
- **"Buscar" enfoca un campo provisorio, que no se ve, mientras abre el catálogo** (`catalogo/buscador.ts`).
  *Motivo:* iOS solo abre el teclado si algo recibe el foco en el mismo toque, y el buscador todavía no existe. Después el foco pasa al de verdad.
- **Con una hoja abierta, el Atrás del celular cierra solo la hoja** (guard `atrasCierraHoja`). El router usa `canceledNavigationResolution: 'computed'`, para que al frenar el Atrás el historial quede como estaba.
  *Motivo:* en el iPhone del usuario, el gesto cerraba la hoja y además volvía a la pantalla anterior. Se descartó sumar un paso al historial por cada hoja: había que sacarlo al cerrarla con un botón, y eso se cruzaba con el cambio de pantalla de la acción confirmada.
- **Los cambios de Ventas que pidió el usuario van en otra rama, después del rediseño** (009 en el roadmap): número de venta, motivo de anulación, y devoluciones y cambios.
  *Motivo:* tocan la base y el backend, y las devoluciones necesitan su propia spec.
- **La portada del inicio lleva solo el título, sin "Ver vestidos"** (cambia CA-8 y RN-1). La foto entera sigue siendo un link a la categoría.
  *Motivo:* lo pidió el usuario en la prueba manual.
- **En el panel, volver a una lista es el Atrás del navegador si se entró desde ella** (`DESDE_LA_LISTA` y `appVolverA`). Si se entró por otro lado, va a la lista sin filtros. Es el mismo criterio que `DESDE_UNA_TARJETA` en el catálogo.
  *Motivo:* la flecha perdía la categoría elegida, y el Atrás no (prueba manual del usuario).
- **Con el teclado abierto, la barra y el botón fijo de abajo se esconden** (`Teclado`). Se mide el alto que se ve y no el foco.
  *Motivo:* al deslizar quedaban flotando, con un espacio blanco hasta el teclado. En Android se puede cerrar el teclado con el campo todavía enfocado, y la barra no volvería.
- **Un stock sin guardar siempre viaja con el número que la dueña vio al cambiarlo**, aunque la pantalla ya haya traído uno más nuevo de los otros talles (code review de la T17).
  *Motivo:* ese número es el que le permite al backend darse cuenta de que hubo una venta en el medio. Con el nuevo, lo escrito antes de la venta la pisaba.
- **Lo que se escribe en un buscador espera si se está yendo a otra pantalla** (`shared/esperar-navegacion.ts`), y cambiar solo los filtros de la URL ya no cierra una confirmación abierta.
  *Motivo:* con una conexión lenta, la búsqueda cancelaba el cambio de pantalla y el toque se perdía.
- **La página reserva el alto del encabezado y de la barra al enfocar algo** (`scroll-padding`, en `styles.css`).
  *Motivo:* al recorrer con Tab, lo enfocado quedaba escondido detrás de la barra de abajo. Ni los tests ni Lighthouse lo detectan.

Etapa 6, el panel (2026-12-23):

- **El marco del panel no pone márgenes: los pone cada pantalla** (T11).
  *Motivo:* en el diseño nuevo las fotos llegan hasta el borde.
- **La fecha de "Hoy" es la de los datos que se ven, no la del reloj** (T11).
  *Motivo:* si a la mañana no se pudo actualizar, las ventas de ayer no pueden aparecer como de hoy.
- **Los filtros de la lista de prendas viven en la URL** (T12), como los del catálogo y el período de las ventas.
  *Motivo:* recargar o volver de una prenda los perdía (CA-57).
- **La lista de prendas ya no dice la categoría de cada una** (T12, cambia CA-28 de la 002).
  *Motivo:* el lienzo la reemplaza por las pestañas de categorías.
- **El stock se guarda solo, y de cada talle viaja un pedido por vez** (T13). Lo que se toca mientras tanto sale después, con el stock recién guardado como "anterior". El pedido va con `keepalive`, para que llegue aunque se cierre la página.
  *Motivo:* con dos pedidos a la vez, el backend rechazaría el segundo como si una venta hubiera cambiado el stock.
- **Una venta anulada sigue mostrando el medio de pago** (T14). El lienzo lo saca.
  *Motivo:* sirve para saber cómo devolver la plata.
- **El buscador de "Nueva venta" arranca con todas las prendas** (T15), y se cierra con el historial.
  *Motivo:* se puede elegir sin escribir, y el Atrás del celular hace lo mismo que la flecha.
- **Una pantalla puede cambiar el encabezado del panel con `EncabezadoPropio`** (T15).
  *Motivo:* el buscador vive en la misma ruta que la venta, y los datos de la ruta no alcanzan para decir "Agregar prenda".
- **Para borrar algo en uso de las listas no se consulta al backend** (T16): el aviso sale de la cantidad que ya se ve en la fila.
  *Motivo:* mandar el pedido sin preguntar podría borrarlo, si justo dejó de usarse.

## 2026-12-22: Se rehace la estética de Blest

- **Con el MVP completo, lo próximo es un rediseño visual de la app.** El orden queda: rediseño → deploy → 007 (ganancia), que el usuario dejó para más adelante.
  *Motivo:* al usuario la app le resulta muy genérica y no quiere que parezca hecha por IA. El deploy va al final, porque quiere tomarse el tiempo de aprenderlo.
- **La paleta de colores no cambia.** Lo demás de "Bordó satinado" (2026-12-17) queda abierto: tipografías, formas, composición y componentes.
  *Motivo:* el usuario está conforme con los colores.
- **Las tres primeras direcciones se descartaron:** "A. Afiche", "B. Etiqueta" y "C. Encaje" (lienzo: https://claude.ai/artifact/VJ6kKZuUYkaQqB2QNxYw4y).
  *Motivo:* ninguna terminó de convencer al usuario.
- **La base del rediseño es el catálogo de Enbabia, con rasgos de Cataleia.** El usuario trajo cuatro referencias (Lioness, Oh Polly, Enbabia y Cataleia) y eligió esas dos. Enbabia es la que más le gustó.
  *Motivo:* son tiendas donde la foto hace el diseño y el resto es neutro, lo contrario de la primera ronda.
- **El inicio y el catálogo van en pantallas separadas.** El inicio tiene la portada, las categorías con foto y las recién llegadas; el catálogo, el buscador, los filtros y la grilla. Reemplaza la idea anterior de poner la portada arriba de la grilla.
  *Motivo:* lo propuso el usuario al ver el diseño. Con la barra de abajo, cada pantalla tiene su lugar y se llega al catálogo con un toque.
- **La dirección elegida es la "versión F"** (https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-f). Parte de la E, con las correcciones del usuario: encabezado claro con el logo oscuro, Jost en los nombres y precios, y fotos de la prenda que se deslizan, sin miniaturas. De la E quedan la portada con su letra (Bodoni Moda cursiva) y la barra fija de abajo.
  *Motivo:* le gustaron la D y la E, más la E, y eligió qué tomar de cada una.
- **La barra fija y la cinta de avisos van en `tinta` (casi negro), con letra blanca.** Se descartaron la barra bordó, la clara y la chocolate.
  *Motivo:* al usuario no le cerraba el bordó, y eligió la negra después de comparar las tres opciones en pantalla.
- **En la prenda, "Consultar por WhatsApp" reemplaza a la barra.** Es una propuesta de Claude Code que el usuario vio y no objetó: se confirma en la spec.
  *Motivo:* con dos botones de WhatsApp a la vista, la clienta podría usar el general y mandar el mensaje sin la prenda, el talle ni el color.
- **El catálogo no lleva pie de página ni fondos rosas.** El "Escribinos por WhatsApp" del pie (004) pasa a la barra de abajo. La cinta "Envíos a todo el país. Comprás por WhatsApp" se queda arriba del inicio.
  *Motivo:* al usuario no le gustaron el contenido del pie ni esos colores; el mensaje de la cinta sí le sirve.
- **El diseño del panel en el celular está aprobado** (https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-panel): es el catálogo visto desde adentro, con las mismas fotos, letras y barra negra, y sin cajas con borde. El usuario aceptó estos cambios sobre lo que ya había:
  - **"Salir" pasa de la barra al encabezado**, y la barra queda con Inicio, Prendas, Ventas y Listas (cambia CA-2 y CA-3 de la 006). *Motivo:* no tocarlo sin querer y tener la misma barra de cuatro que el catálogo.
  - **En "Nueva venta", "Confirmar venta por $ …" reemplaza a la barra.** *Motivo:* es la única acción de esa pantalla, y se ve el total antes de confirmar.
  - **En "Para reponer", cada prenda muestra hasta dos talles y "y N más"**; "Ver las N" abre todas con el detalle completo (cambia CA-4 y CA-6 de la 006). *Motivo:* son fotos que se deslizan, y una prenda agotada en todos sus talles estiraría la fila.
  - **En una prenda, el orden es fotos, visibilidad, stock y datos**, con el stock agrupado por color y botones − y +. *Motivo:* el stock es lo que más se toca, y a esa pantalla se llega desde las alertas.
- **El catálogo en computadora está aprobado** (https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-compu). La barra de abajo no se muestra y sus cuatro destinos pasan al encabezado; los filtros quedan a la vista, a la izquierda; la portada va al lado de las categorías, y en la prenda el encabezado no lleva WhatsApp.
  *Motivo:* las fotos de Blest son verticales y a todo el ancho cortarían la prenda. En la prenda queda un solo WhatsApp, el que lleva la prenda, el talle y el color.
- **Se dibujan todas las pantallas del panel antes de la spec**, también Listas, "Nueva prenda", el detalle de una venta y el login.
  *Motivo:* Antigravity implementa desde los archivos, y lo que no está dibujado lo tendría que improvisar.
- **Listas, "Nueva prenda", la prenda recién creada, el detalle de una venta y el login también están aprobados**, con estos cambios:
  - **Categorías, Talles y Colores son pestañas de una sola pantalla**, sin el menú intermedio. *Motivo:* un toque menos.
  - **Las confirmaciones (borrar, anular) usan una hoja que sube desde abajo**, en lugar del cartel del navegador (`window.confirm`). *Motivo:* tener el estilo de Blest y quedar al alcance del pulgar.
  - **El detalle de una venta muestra la foto de cada prenda.** Suma un cambio chico en el backend, porque hoy la API no la manda.
- **El inicio del panel empieza por "Hoy"** (opción 3 de https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-inicio): el título, la fecha chica y gris al lado, el total del día, la cantidad de ventas y un botón "Nueva venta". En la sección "Ventas" queda solo "Este mes". El encabezado tiene fondo blanco y una línea abajo, y queda fijo al deslizar.
  *Motivo:* al usuario no le gustaban la fecha suelta ni el botón "Registrar una venta" a todo el ancho, y sin división el logo parecía parte del contenido. Se descartaron una fila única con la fecha y la acción, y un "+" en el centro de la barra.
- **"Salir" es un ícono (puerta con flecha) en el encabezado, y pregunta antes de salir** con la hoja que sube desde abajo. Va en las pantallas principales del panel: Inicio, Prendas, Ventas y Listas.
  *Motivo:* el usuario lo eligió entre tres opciones (https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-salir). Se descartaron un menú "Tu cuenta" y un "Salir del panel" al final del inicio.
- **Todo el panel lleva el encabezado blanco con la línea abajo**, fijo al deslizar, salvo el login, que no tiene encabezado.
  *Motivo:* es el que el usuario eligió para el inicio, y así todas las pantallas son iguales.
- **En el detalle de una venta, el total es el título.** La fecha (Jost, 16 px, gris) va debajo, junto con el medio de pago.
  *Motivo:* al usuario no le gustaba la fecha como título en cursiva, y en una venta lo que más importa es el total.
- **La spec del rediseño está aprobada** (`specs/rediseno-visual/spec.md`), con sus seis propuestas: el inicio en `/` y el catálogo en `/prendas`; "Catálogo" y "Buscar" en la barra; el WhatsApp de la prenda reemplaza a la barra; solo se marcan las inactivas y las ventas van por día; versión de computadora desde 1024 px; y el encabezado del catálogo sin línea.
- **El plan del rediseño está aprobado** (`specs/rediseno-visual/plan.md`). Lo principal:
  - **Un solo pedido para el inicio** (`GET /api/public/inicio`), sin migraciones. *Motivo:* un solo estado de carga y de error, como el dashboard.
  - **Una foto mediana de 800 px** para el catálogo; la miniatura de 400 px queda para el panel. A las fotos locales se les genera a mano, una sola vez. *Motivo:* con 400 px se verían borrosas, y todavía no hay producción.
  - **Las hojas usan el `<dialog>` nativo**, y un servicio `Confirmacion` reemplaza a `window.confirm`. *Motivo:* sin librerías, y con el foco y Escape resueltos.
  - **El stock con − y + se guarda solo a los 1,5 segundos del último toque**, y también al salir. *Motivo:* en iPhone los botones no reciben el foco, así que guardar al salir de la fila no funcionaría.
  - **Dependencia nueva: `@fontsource/gloock`**, solo para el logo. *Motivo:* es la letra del diseño aprobado, y se sirve desde el propio sitio.
- **Esta feature la implementa Claude Code**, no Antigravity. Es una excepción pedida por el usuario: los roles de `AGENTS.md` no cambian para las demás.
- **La portada del catálogo es fija por ahora:** la foto, el título, el texto del link y la categoría van juntos en un solo archivo del frontend. Que la dueña la cambie desde el panel pasa a la **008**, la próxima feature.
  *Motivo:* es una función nueva (pantalla, tabla y subida de foto) y mezclarla con el cambio visual haría todo más largo de revisar.
- **Las fotos de las categorías del inicio son automáticas:** la foto principal de la prenda activa más nueva de cada una, con prioridad para las que tienen stock. Se muestran las cuatro categorías con más prendas activas.
  *Motivo:* la dueña no carga nada extra y se renuevan solas. Se descartó subir una foto por categoría desde Listas.
- **Los diseños se muestran con fotos reales de Blest.** El usuario autorizó bajar doce de su Instagram para el lienzo privado (https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb). No van al repo.
  *Motivo:* con prendas dibujadas, cualquier diseño parece hecho por IA y no se puede juzgar.
- **Va como mini feature sin número**, en `feature/rediseno-visual` y `specs/rediseno-visual/`, igual que la identidad visual. No se toca código hasta elegir una dirección y aprobar spec y plan.
- **Se suman dos skills de diseño a Claude Code**, además de `frontend-design`, que ya estaba. Son de usuario (`~/.claude/skills/`): no están en el repo ni son dependencias de la app, y Antigravity no las tiene.
  - `impeccable` 4.13.20 (https://github.com/pbakaus/impeccable): comandos para criticar y pulir, y un detector de rasgos típicos de IA. Usa un ejecutable propio en `~/.impeccable/bin/`.
  - `design-taste-frontend` 2.6.0 (https://github.com/Leonxlnx/taste-skill): dirección de arte a partir del brief y revisión en el navegador. Se instaló el paquete compacto.

  *Motivo:* las pidió el usuario. Antes de instalarlas se revisaron: Windows Defender no encontró amenazas, no había instrucciones ocultas, el ejecutable coincide con el hash publicado y está firmado, y el paquete compacto es idéntico al que se arma desde su código. Se instalaron **sin sus hooks**, que corren solos en cada edición o al final de cada turno.

## 2026-12-22: Cierre de la 006 (dashboard)

- **La 006 quedó terminada**, y con ella el MVP. Se mergeó en `develop` con el PR #17. T01 a T07 las hizo Antigravity; la T08 (code review, sus arreglos y el cierre), Claude Code.
- **`PrendasApi` avisa cuando termina un cambio** (`cambios`), igual que `VentasApi`, y el inicio del panel se recarga (T08).
  *Motivo:* el stock se guarda al salir del campo, así que el pedido puede seguir viajando cuando la dueña ya está en el inicio. Sin el aviso, la alerta quedaba con el número viejo.
- **Una pantalla que muestra datos que se cambian en otra tiene que recargarse cuando ese cambio termina, no solo al entrar.**
  *Motivo:* el plan de la 006 lo preveía para las ventas y se olvidó del stock. Tenerlo en cuenta en los próximos planes.
- **`input[type='date']` lleva `appearance: none` en `styles.css`** (T07).
  *Motivo:* en el celular real, su ancho mínimo nativo desbordaba la pantalla de "Nueva venta". DevTools no lo muestra.

## 2026-12-22: Plan de la 006 (dashboard)

- **Un solo endpoint, `GET /api/admin/dashboard`, calculado en el momento.** Sin migraciones ni dependencias nuevas.
  *Motivo:* con un pedido por sección habría cuatro estados de carga y de error, y con mala señal la pantalla quedaría a medias.
- **El inicio se actualiza al volver de otra app (`visibilitychange`), y si falla conserva los datos anteriores con un aviso.**
  *Motivo:* el celular deja la página dormida, y al día siguiente "Hoy" mostraría las ventas de ayer.
- **El período de la lista de ventas pasa a la URL** (`/admin/ventas?periodo=mes`), como los filtros del catálogo.
  *Motivo:* las tarjetas del inicio la abren ya filtrada, y recargar o volver atrás conserva el período.
- **Se quita el saludo con el email del inicio** y se borra `AdminApi` del frontend. El endpoint `/api/admin/me` queda.
  *Motivo:* era otro pedido, con su propio error, solo para mostrar el email.

## 2026-12-22: Spec de la 006 (dashboard)

- **Stock bajo es 2 unidades o menos por variante**, con el mismo número para todas las prendas.
  *Motivo:* coincide con el aviso de "Últimas unidades" del catálogo público, y no le pide a la dueña configurar nada.
- **El dashboard es la pantalla de inicio del panel (`/admin`), con un botón "Inicio" en la barra de abajo**, que pasa a tener cinco.
  *Motivo:* una alerta sirve si se ve sin buscarla. Se descartaron una sección aparte (quedaba a un toque) y repartir los datos entre Prendas y Ventas (no hay un resumen de un vistazo).
- **Las más vendidas son las 5 primeras del mes actual, por unidades.**
  *Motivo:* muestra qué conviene reponer ahora. Por plata no se puede: con el total cambiado a mano, no se sabe cuánto se cobró por cada prenda.
- **Las alertas cuentan solo prendas activas.** Para dejar de ver la alerta de una prenda que no se repone, se la desactiva.
  *Motivo:* evita avisos de lo que ya no se vende, sin sumar una opción para silenciarlos.
- **Primero van las prendas por agotarse (1 o 2 unidades) y después las agotadas.**
  *Motivo:* las agotadas viejas se acumulan y taparían lo que todavía se puede reponer a tiempo.
- **Se quita "Ver mis prendas" del inicio.** *Motivo:* "Prendas" ya está en la barra.

## 2026-12-21: Cierre de la 005 (registro de ventas)

- **La 005 quedó terminada** y va a `develop` con el PR #16. T01 a T09 las implementó Antigravity; la T10 (los hallazgos de los code reviews), Claude Code, a pedido del usuario.
- **Las próximas specs y planes tienen que decir qué pasa cuando algo falla a mitad de camino:** se corta la conexión, se sale de la pantalla, se recarga la página o los datos cambiaron en otro lado.
  *Motivo:* la prueba manual no encontró nada, pero tres code reviews encontraron 20 errores, casi todos de esos casos. Varios podían duplicar una venta, y los más graves venían del plan.

## 2026-12-21: Qué sigue después de la 004 (ventas, dashboard y ganancia)

- **Se siguen la 005 (ventas) y la 006 (dashboard) antes del deploy.**
  *Motivo:* no hay apuro por publicar, y hoy la dueña no tiene registro de lo que vende: está todo en su cabeza.
- **El total de una venta se puede cambiar a mano, y el medio de pago (efectivo o transferencia) es opcional.**
  *Motivo:* el registro tiene que coincidir con lo que se cobró, también cuando hay un descuento, sin sumar pasos obligatorios.
- **La fecha de una venta se puede elegir**: por defecto hoy, puede ser anterior y nunca futura. El stock baja al cargarla, no en esa fecha.
  *Motivo:* la dueña suele estar ocupada y puede cargar la venta otro día. Con la fecha fija, los totales por día y por mes quedarían mal.
- **Una variante con ventas no se puede quitar: queda con stock 0.** Las que nunca se vendieron se quitan como siempre.
  *Motivo:* si se borrara, al anular la venta no habría a dónde devolver el stock.
- **El stock se baja de dos formas, cada una para lo suyo:** las ventas desde Ventas, y a mano solo para reponer o corregir. Al bajarlo a mano, un aviso pregunta si fue una venta (CA-27).
  *Motivo:* la edición a mano hace falta para reponer y para ajustar a lo que hay de verdad, pero usar las dos para una misma venta descuenta dos veces. Pedir un motivo y guardar los movimientos se descartó por ahora: suma una tabla y un paso a cada cambio.
- **Las ventas usan el bloqueo pesimista de la 002**, sobre las prendas y siempre por id ascendente.
  *Motivo:* es el mismo candado que la edición de stock, y el orden fijo evita que dos ventas se traben entre sí.
- **Cada venta lleva una clave de idempotencia** (un UUID con índice único).
  *Motivo:* si se corta la conexión después de guardar, reintentar no registra la venta ni descuenta el stock dos veces.
- **Una venta enviada no se puede editar hasta saber si se registró** (T10). Si el resultado es incierto, solo se reenvía el mismo pedido con la misma clave.
  *Motivo (code review de la 005):* el plan original renovaba la clave con cada cambio, también con el pedido en vuelo. Editar y reintentar podía duplicar la venta.
- **La venta incierta se guarda en `localStorage`** hasta saber si se registró, y "Nueva venta" la recupera (T10).
  *Motivo:* el celular puede descartar la pestaña al pasar a WhatsApp. Sin la clave, cargar la venta de nuevo la duplica.
- **Editar el stock a mano manda también el stock que se veía** (`stockAnterior`), y el backend responde 409 si ya cambió (T10, CA-28).
  *Motivo:* el número nuevo pisa al actual. Desde que las ventas también lo cambian, una pantalla vieja podía borrar un descuento. El bloqueo no alcanza: ordena los pedidos, pero no detecta el dato viejo.
- **La fecha mínima de una venta es el 1/1/2020** (T10).
  *Motivo:* escribir el año con dos cifras guardaba el 0026, y la venta no aparecía en ningún período.
- **`Avisos.mostrarError` queda en pantalla hasta que se cierra** (T10), y es solo para algo que termina cuando la dueña ya está en otra pantalla.
  *Motivo:* un aviso de 3 segundos se puede perder, y creería que la venta quedó registrada.
- **La ganancia va en una feature futura (007)**, después de la 006.
  *Motivo:* le permite a la dueña controlar el negocio, pero necesita cargar el precio de costo de cada prenda. Se deja afuera de la 005 para no agrandarla.

## 2026-12-21: Cierre de la 004 y primera feature con dos agentes

- **La 004 (botón de WhatsApp) quedó terminada**: T01 a T04 implementadas por Antigravity, probadas en un celular de verdad, y el `/code-review` de Claude Code no tuvo hallazgos. Va a `develop` con el PR #15. Con ella, la app ya se puede usar con clientas reales.
- **El flujo con dos agentes funcionó bien y se mantiene igual.** Según el usuario, a Antigravity le alcanzó la información de `tasks.md` (sin el chat de la planificación) y explicó bien los conceptos nuevos de cada tarea. Antigravity también tildó las tareas, anotó los resultados y mantuvo el roadmap al día.
  *Motivo:* es la prueba de que las tareas con archivos, qué hacer, cómo se prueba y cuándo está terminada (constitution §6) alcanzan por sí solas. Se sigue con ese formato en la 005.
- **Un commit por tarea** (`feat(004): … (T0n)`), más uno `docs:` para la planificación y otro para el cierre.
  *Motivo:* el historial queda claro y cada tarea se puede revertir sola.

## 2026-12-21: Spec de la 004 (botón de WhatsApp)

- **El número de WhatsApp se configura en un solo archivo del frontend** (`5493885255830`, formato `wa.me`). No va en el backend ni se edita desde el panel.
  *Motivo:* casi nunca cambia y no es un secreto (está en cada link). Una variable del backend sumaba un endpoint y una llamada, y editarlo desde el panel, una tabla, una migración y una pantalla. Cambiarlo cuesta un nuevo deploy, y es aceptable.
- **El mensaje se adapta a lo que eligió la clienta**: siempre lleva nombre, precio y link; suma talle y color si los eligió, y si no, pregunta por ellos. El botón nunca obliga a elegir.
  *Motivo:* la dueña no tiene que repreguntar, y no se frena a quien solo quiere consultar.
- **Sin stock, el botón se muestra igual, con el texto "Consultar si vuelve a entrar".**
  *Motivo:* aprovecha el interés de la clienta en vez de perderlo, igual que la decisión de la 003 de dejar visibles las prendas sin stock.
- **Hay un link general "Escribinos por WhatsApp" en las pantallas públicas, no flotante.**
  *Motivo:* sirve para consultas generales (envíos, formas de pago). Un botón flotante tapa la grilla y "Ver más" a 360 px.
- **Los textos de los mensajes son una propuesta** que la dueña puede ajustar más adelante.

## 2026-12-21: Flujo con dos agentes (Claude Code + Antigravity) y AGENTS.md

- **Claude Code planifica y revisa; Antigravity implementa.** Claude escribe `spec.md`, `plan.md` y `tasks.md`. Antigravity (`agy`) implementa cada tarea y corre sus tests. Al final, Claude hace el `/code-review` de la feature completa y cierra la documentación antes del PR. Los roles están en `AGENTS.md` ("Roles").
  *Motivo:* el usuario tiene las dos suscripciones y quiere cuidar los límites de uso de cada una. Además, un revisor que no escribió el código encuentra más errores que el que lo escribió.
- **Los conceptos nuevos de cada tarea los explica Antigravity**, en el chat y antes de implementar, con el sí del usuario. El subagente `profesor` de Claude queda para los temas grandes o cuando el usuario lo pida.
  *Motivo:* el que implementa es el que sabe qué tiene de nuevo cada tarea, y así la explicación queda pegada al código.
- **El contexto común pasa a `AGENTS.md`** (raíz, `backend/` y `frontend/`). Los `CLAUDE.md` solo lo importan (`@AGENTS.md`), y el de la raíz suma lo propio de Claude. Los de `backend/` y `frontend/` se movieron con `git mv` para no perder el historial. No se crea `GEMINI.md` ni `.agents/rules/`.
  *Motivo:* `AGENTS.md` es el estándar que leen casi todos los agentes, Antigravity incluido. Con una sola fuente, las reglas no se desincronizan entre los dos agentes.
- **El `AGENTS.md` raíz pide leer el de `backend/` o `frontend/` antes de tocarlos.** Verificado con `agy -p` (Antigravity 1.6.1):
  - desde la raíz, carga `AGENTS.md`, conoce su rol y dice que leería `backend/AGENTS.md` antes de tocar el backend;
  - arrancado desde `backend/`, carga los dos `AGENTS.md`.

  *Motivo:* en una sesión que arranca en la raíz no está confirmado que cargue solo el de la subcarpeta, y la instrucción lo asegura.
- **Ningún agente edita `AGENTS.md` ni `CLAUDE.md` sin pedido**, incluido el `/learn` de Antigravity, que agrega reglas solo.
- **Las tareas de `tasks.md` tienen que alcanzar por sí solas**: archivos, qué hacer, cómo se prueba y cuándo está terminada (constitution §6, "Formato de `tasks.md`").
  *Motivo:* Antigravity no ve el chat donde Claude planificó.
- **En Orca se usa un solo workspace, el principal**, con una terminal de Claude Code y otra de Antigravity, que trabajan por turnos y nunca editan a la vez. Las ramas se cambian con git en ese workspace. Se borraron los workspaces de prueba `martinnzx/Gemini` y `martinnzx/GPT-Astra`.
  *Motivo:* se trabaja una feature por vez, así que no hacen falta carpetas paralelas. Un worktree nuevo no tiene lo que está fuera de git (`.env`, `docs/learning/`, `node_modules`). Al principio se había propuesto un workspace por feature, y se descartó por eso mismo. Un worktree extra queda solo para trabajar dos ramas a la vez.

## 2026-12-18: Cierre de la 003

- **La 003 (catálogo público con filtros) se mergeó en `develop` con el PR #12**, con el CI en verde. Se cerró con la prueba manual a 360 px (T12) y un `/code-review` con 2 hallazgos, resueltos antes del PR. Las decisiones técnicas están en las entradas "Spec de la 003" e "Implementación de la 003".
- **Lo próximo es la 004 (botón de WhatsApp)**, en `feature/004-whatsapp`, y arranca por la spec. Las preguntas abiertas (dónde se configura el número, qué dice el mensaje, qué pasa sin stock) están en la sección "Próxima sesión" del roadmap. Con la 004 terminada, la app se puede usar con clientas reales. `develop` → `main` queda para cuando el usuario quiera publicar.

## 2026-12-18: La regla de documentación pasa a la constitution

- **`specs/constitution.md` §6 suma "Documentación siempre al día (obligatorio)"**: qué se actualiza al cerrar cada tarea o hito, y que las secciones de estado del roadmap se reescriben en vez de agregarles un párrafo. `CLAUDE.md` ya tenía la lista; ahora también tiene esta última regla.
  *Motivo:* al cerrar la implementación de la 003, el roadmap quedó con "Lo primero" describiendo el arranque de la 003 y la tabla del MVP en ⬜, aunque abajo había un párrafo con el estado real. El usuario lo marcó: la documentación es el contexto de cada sesión y tiene que estar siempre al día.

## 2026-12-18: Implementación de la 003 (catálogo público)

- **Los ids de la URL del catálogo se validan en el frontend con `idDeUrl`** (`filtros-url.ts`): solo un entero positivo que entre sin redondeos en un número de JavaScript. Un id inválido en `/prendas/:id` muestra "Esta prenda ya no está disponible" sin llamar al backend, y en los filtros de la grilla se ignora. Salió del code review de la T13.
  *Motivo:* el backend contesta 400 a un id que no es un `Long`, y la pantalla quedaba en un error con "Reintentar" que nunca funcionaba. Para la clienta, un link roto es una prenda que no existe (CA-25).

- **El aviso de stock bajo es un enum, `AvisoStock`: `ULTIMA_UNIDAD` (queda 1), `ULTIMAS_UNIDADES` (quedan 2) o `null`**, en lugar del booleano `pocasUnidades` del plan. El detalle muestra "¡Última unidad!" o "¡Últimas unidades!", como pide el CA-20. Primero se implementó con el booleano y un solo texto; el usuario eligió corregirlo el mismo día.
  *Motivo:* la spec aprobada ya aceptaba "Última unidad". Avisar que queda 1 no revela nada sensible: lo que se protege es el inventario completo (RN-2), y con 3 unidades o más no sale ningún aviso.
- **`appChip` suma la variante `tachado`** (deshabilitado, tachado y apagado) para los talles sin stock. Los colores usan un componente propio del catálogo, `appCirculoColor` (`features/catalogo/circulo-color.ts`), que comparten el panel de filtros y el detalle.
  *Motivo:* la regla de `frontend/CLAUDE.md`: a un componente base no se le pisan clases, se le agrega una variante.
- **`formatearPrecio` pasó a `shared/precio.ts`.** `prendas-api.ts` lo reexporta, así el panel no cambió.
  *Motivo:* el catálogo público no tiene que importar código del admin.
- **El carrusel de fotos usa `scroll-snap` y calcula la foto actual en el evento `scroll`** (`scrollLeft / ancho`), en vez del `IntersectionObserver` del plan.
  *Motivo:* hace lo mismo con una línea y sin observadores que limpiar, y se puede probar en jsdom.
- **"Volver al catálogo" del detalle es el Atrás del navegador si la clienta pasó por la grilla, y un enlace a `/` si entró directo por un link.** Lo decide `CatalogoEstado.vinoDeLaGrilla()`.
  *Motivo:* el Atrás devuelve la misma grilla y el mismo scroll (CA-15). Con un link compartido no hay grilla atrás, y el Atrás sacaría a la clienta de la página.

## 2026-12-18: Spec de la 003 (catálogo público)

- **El catálogo nunca muestra el número de stock.** Los endpoints públicos dicen solo si una variante tiene stock y si le quedan pocas unidades (1 o 2: "Última unidad" o "Últimas unidades").
  *Motivo:* es lo habitual en las tiendas chicas de ropa. A la clienta le alcanza con saber si hay, el aviso de pocas unidades apura la compra, y el inventario no queda a la vista de la competencia.
- **Las prendas sin stock siguen visibles,** con la etiqueta "Sin stock" y al final del listado, en cualquier orden. Sus talles y colores aparecen tachados.
  *Motivo:* los links compartidos en Instagram no se rompen y la clienta puede preguntar si vuelve a entrar. Para ocultar una prenda, la dueña la desactiva.
- **Los filtros de talle y color cuentan solo las variantes con stock.** Las categorías sin prendas activas no aparecen en los chips. La búsqueda es solo por nombre.
  *Motivo:* evitar filtros que no devuelven nada útil, y que la búsqueda dé los mismos resultados que en el panel admin.
- **Paginación con el botón "Ver más", de a 12 prendas.**
  *Motivo:* en el celular es más cómodo que el scroll infinito, que no deja llegar al pie y pierde la posición al volver del detalle, y que las páginas numeradas, de botones chicos.
- **Cada prenda tiene su URL (`/prendas/:id`) y los filtros viven en la URL.** Las URLs con el nombre de la prenda (slug) van al backlog.
  *Motivo:* la venta pasa por Instagram y WhatsApp, y poder mandar el link de una prenda o de una búsqueda vale mucho.
- **El inicio es la grilla directo, en 2 columnas en el celular.** Es una excepción a la regla "una columna por defecto" de la constitution §7, solo para la grilla del catálogo.
  *Motivo:* es el patrón de casi todas las tiendas de ropa. Con una columna, cada prenda ocupa toda la pantalla y se ven muy pocas.

## 2026-12-17: Identidad visual

- **Dirección elegida: "A. Bordó satinado"** (lienzo con las tres propuestas: https://claude.ai/artifact/1sHsvct7sGqSGBNNgw9AzF). Sujeta a cambios más adelante.
  - Colores: bordó `#6B1530` como color de marca, sobre fondo `#FBF7F5`, con tinta `#1C1215`, chocolate `#4A2C24` y rosa polvo `#EBC9CC`.
  - Tipografías: Bodoni Moda para el logo, los títulos y los precios; Jost para los textos y el panel.

  *Motivo:* el usuario la eligió entre tres direcciones armadas a partir de dos fuentes.
  - El Instagram de la marca (@blest_clothess): vestidos de fiesta en negro, bordó, chocolate y marfil, y un logo serif "BLEST".
  - Su brief: boutique elegante, clientas de 16 a 25 años y precio accesible.

  Las otras dos direcciones eran "Cemento y sombra" (el fondo de sus fotos) y "Noche de gala" (oscura, con champagne).
- **Fuentes con `@fontsource-variable/bodoni-moda` y `@fontsource-variable/jost`** (dependencias nuevas, licencia OFL), importadas en `styles.css`. De Bodoni se usa la versión con ajuste óptico (`opsz.css`).
  *Motivo:*
  - Es la forma más común de alojar fuentes de Google en un proyecto con npm.
  - Las fuentes se versionan en `package.json`, y los `@font-face` ya vienen escritos (`font-display: swap` y `unicode-range`) junto con la licencia.
  - El build les pone un hash en el nombre, así que se pueden cachear para siempre.
  - No hay pedidos a Google Fonts, por privacidad y velocidad, y no suman JavaScript.
  - Se descartó bajar los `.woff2` a mano, porque eso implica escribir los `@font-face` y actualizarlos uno mismo.
  - El ajuste óptico engrosa los trazos finos en tamaños chicos: cuesta unos 20 KB más que la versión de solo peso.
- **El `@theme` borra la paleta de Tailwind (`--color-*: initial`) y define tokens con nombres por función** (`fondo`, `tinta`, `marca`, `error`...).
  *Motivo:* solo existen los colores de Blest, así que no se puede meter un `bg-pink-500` por error. Además, cambiar la marca se hace en un solo archivo. También desaparecen `white` y `black`: se usan `blanco` y `tinta`.
- **Los componentes base de `shared/ui/` se ponen como atributos sobre los elementos nativos**:
  - `<button appBoton>` y `<a appBoton>`;
  - `<input appEntrada>`, que también sirve para `select` y `textarea`;
  - `<button appChip>`.
  
  No se usan componentes que envuelven (`<app-boton>`). `<app-campo>` y `<app-logo>` sí son componentes, porque dibujan su propio contenido.
  *Motivo:* el elemento sigue siendo un botón, un input o un enlace de verdad, con su teclado, `disabled`, `formControlName` y `routerLink`. Además, los tests que buscan elementos por rol o por texto no se rompen. Es el mismo criterio que usa Angular Material (`button[mat-button]`).
- **A un componente base solo se le suman clases de ubicación**, y si hace falta otro aspecto se agrega una variante (así salieron `icono` e `icono-peligro`).
  *Motivo:* cuando dos clases de Tailwind tocan la misma propiedad (por ejemplo, `px-0` y `px-5`), gana la que quedó después en el CSS generado, y ese orden no se controla. Lo mismo pasaba con la pestaña activa del panel (`routerLinkActive` contra el color de base). Se resolvió con la variante `aria-[current=page]:`, que gana siempre porque su selector es más específico.
- **El filtro de estado del listado de prendas pasó de un desplegable a chips** (Todas, Activas, Inactivas).
  *Motivo:* filtrar lleva un toque en vez de dos, y se ve a la vista qué filtro está puesto. La categoría sigue en un desplegable, porque puede tener muchas opciones.
- **La identidad visual se trabaja como una mini feature, con spec propia (`specs/identidad-visual/`), en la rama `feature/identidad-visual`.** No lleva número del MVP, porque no es una funcionalidad para la clienta.
  *Motivo:* mantener el ciclo SDD (spec, plan y tasks) sin correr la numeración de las features del roadmap.

## 2026-12-18: Cierre de la identidad visual

- **La identidad visual se mergeó en `develop` con el PR #10**, con el CI en verde. Las decisiones están en la entrada del 2026-12-17. La prueba manual (T09) quedó parcial, y lo que falta está en los pendientes chicos del roadmap.
- **Lo próximo es la 003 (catálogo público con filtros)**, en `feature/003-catalogo-publico`. Arranca por la spec. La propuesta "A" del lienzo sirve de referencia visual para el catálogo y el detalle de una prenda.

## 2026-12-18: Cierre de la 002

- **La 002 (gestión de catálogo) se mergeó en `develop` con el PR #8**, con el CI en verde. Se cerró con la prueba manual (T20) y un `/code-review` cuyos 5 hallazgos se resolvieron antes del PR. Las decisiones técnicas de la feature están en las entradas del 2026-12-14 y del 2026-12-17.
- **Lo próximo es la identidad visual, antes de la 003** (ya decidido el 2026-12-14: la elegimos nosotros). `develop` → `main` queda para cuando el usuario quiera publicar.

## 2026-12-17: Cómo se explican los conceptos nuevos

- **Los conceptos nuevos se explican en el chat, antes de implementar.** Antes de cada tarea se le pregunta al usuario qué es lo nuevo que no conoce, y se explica cuando él da el sí. El subagente `profesor` (apuntes en `docs/learning/`) queda solo para cuando el concepto lo requiere o el usuario lo pide. Está en `CLAUDE.md`.
  *Motivo:* decisión del usuario. Las explicaciones en el chat son más ágiles y quedan pegadas a la tarea.
- **Al terminar una feature, una tarea o un hito importante, se repasa y actualiza toda la documentación y la memoria antes del commit o del PR** (la lista está en el `CLAUDE.md` raíz). El usuario lo marcó como importantísimo.
  *Motivo:* la documentación es la memoria del proyecto entre sesiones. Al abrir el PR de la 002, el roadmap quedó diciendo "sin push": actualizar solo la línea tocada no alcanza.

## 2026-12-17: Implementación de la 002

- **Las consultas que cuentan prendas y variantes (T03 a T05) se escribieron en SQL nativo y después de la T06 se pasaron a JPQL**, con una proyección por interfaz (`CategoriaConCantidad`, etc.).
  *Motivo:* mientras no existían las entidades `Prenda` y `Variante`, JPQL no podía consultarlas. En JPQL Hibernate revisa las consultas al arrancar y no hacen falta alias entre comillas.
- **Variantes y fotos de una prenda van en un `Set` con `@OrderBy`, no en un `List`** (T06).
  *Motivo:* el detalle las trae juntas en una consulta (`@EntityGraph`), y Hibernate no puede traer dos `List` a la vez (`MultipleBagFetchException`). `Variante` y `FotoPrenda` no redefinen `equals`/`hashCode`: alcanza la identidad dentro de la transacción.
- **En `PrendaRequest` el precio es `BigDecimal` con `@Digits(integer = 9, fraction = 0)` y `@Positive`**; en la entidad sigue siendo `int` (T07).
  *Motivo:* con `Integer`, Jackson convierte `1500.5` en `1500` sin avisar. Así un precio con decimales da 400 con `errores.precio` (CA-10).
- **Si la categoría elegida para una prenda ya no existe, la respuesta es 409, no 404 ni 400** (T07). Mismo criterio que la lista de talles desactualizada (T04): la pantalla quedó vieja.
- **El backend acepta solo JPEG y PNG, no WebP** (T09). Diferencia con la spec (CA-18 dice JPEG, PNG o WebP).
  *Motivo:* ImageIO (lo que trae Java) no lee WebP y no queremos sumar una librería. No afecta a la dueña: el navegador convierte toda foto a JPEG antes de subirla (T18). Si un celular no pudiera convertirla, el 400 dice "El archivo no es una imagen JPEG o PNG.".
- **`ProcesadorImagen` rechaza imágenes de más de 250 millones de píxeles y las lee con subsampling** (T09).
  *Motivo:* las medidas se leen del encabezado antes de cargar la imagen, así una "bomba" (un PNG chico que dice medir 100.000 × 100.000) no se come la memoria. El subsampling lee solo 1 de cada N píxeles cuando la foto es mucho más grande que 1600 px.
- **La orientación EXIF no se aplica en el backend** (T09).
  *Motivo:* el canvas del navegador ya dibuja la foto derecha al achicarla (T18). Si alguna vez se sube sin pasar por el navegador, la foto podría quedar girada: anotado como limitación.
- **Las respuestas de fotos traen `url` y `urlMiniatura`, no la `clave`** (T10). `FotoUrls` arma las rutas `/api/public/fotos/<clave>.jpg` y `<clave>-min.jpg`.
  *Motivo:* el frontend no tiene que saber cómo se nombran los archivos. Cuando las fotos pasen a la nube, cambia solo `FotoUrls`.
- **Los archivos se sincronizan con la transacción mediante `DespuesDeTransaccion`** (T10, T11): al subir, si la transacción falla se borran los archivos recién guardados (`alDeshacer`); al borrar una foto o una prenda, los archivos se borran recién después del commit (`alConfirmar`).
  *Motivo:* el disco no participa de la transacción de la base. Así nunca queda una foto en la base sin archivo; en el peor caso queda un archivo huérfano, que no rompe nada.
- **Las fotos públicas se sirven con `Cache-Control: max-age=1 año, immutable`** (T10).
  *Motivo:* el nombre de cada archivo es un UUID nuevo, así que su contenido nunca cambia: el celular la descarga una sola vez.
- **Frontend: las tres pantallas de listas (Categorías, Talles, Colores) son un solo componente, `ListaEditable`** (T14). La ruta le dice cuál mostrar (`data.tipo`) y `config.ts` reúne lo que cambia: textos, endpoints, flechas de orden (talles) y muestra de color (colores).
  *Motivo:* el comportamiento es idéntico (agregar, editar, borrar con confirmación, mensajes de los 409). Tres copias habrían sido tres lugares para corregir cada bug.
- **Las confirmaciones usan `window.confirm`** (T14, T17 a T19).
  *Motivo:* en el celular abre el diálogo nativo, que es claro y accesible, sin sumar un componente de diálogo. Si más adelante hace falta algo más lindo, se cambia en un solo tipo de lugar.
- **La edición de una prenda tiene secciones hijas (`Variantes`, `Fotos`) que reciben la prenda con `input()` y avisan los cambios con `output()`** (T17, T18). El padre (`Editar`) es el único dueño de la prenda.
  *Motivo:* así el interruptor Activa siempre sabe si ya hay fotos y variantes, sin volver a pedir la prenda al backend.
- **El achicado de fotos en el navegador (`AchicarImagen`) es un `@Service()`, no una función suelta** (T18). Usa `createImageBitmap` (aplica la orientación EXIF) y un canvas a JPEG de 1600 px con calidad 0,85.
  *Motivo:* el navegador de los tests (jsdom) no tiene canvas; como servicio, los tests lo reemplazan por uno falso. La cuenta de las medidas (`medidasAchicadas`) es una función pura y sí se prueba.
- **Las modificaciones de una prenda la bloquean en la base primero (`PrendaRepository.bloquear`: `SELECT id FROM prenda WHERE id = ? FOR UPDATE`)** (hallazgo del `/code-review`, T21). Lo usan todas las escrituras de `PrendaService` y `FotoService`; ver el detalle no bloquea.
  *Motivo:* las reglas se revisan leyendo y después escribiendo ("¿tiene menos de 8 fotos?", "¿es la última variante?"); dos pedidos a la vez (doble toque, reintento del celular) podían pasar los dos. Se eligió un bloqueo pesimista (y no `@Version`) porque con una sola admin casi nunca hay espera, y la segunda acción simplemente se aplica después en vez de fallar. Va en una consulta aparte porque Postgres no acepta `FOR UPDATE` con los LEFT JOIN del detalle. No se agregó un `UNIQUE(prenda_id, orden)`: reordenar cambia varios órdenes en el mismo flush y chocaría a mitad de camino.
- **El stock de una variante se guarda al salir del campo (`change`)**, no al escribir cada número ni solo con el botón "Guardar" (hallazgo del `/code-review`, T21).
  *Motivo:* la pantalla dice "Cada cambio se guarda al instante"; si la dueña cambiaba el número y se iba sin tocar "Guardar", se perdía. Guardar en cada tecla mandaría un pedido por número.
- **El precio acepta el punto solo como separador de miles ("18.000", "1.500.000")**; cualquier otro punto es un decimal y se rechaza (hallazgo del `/code-review`, T21).
  *Motivo:* borrar todos los puntos convertía "1500.50" en $150.050 sin ningún error.
- **Toda acción que se guarda al instante muestra un aviso de confirmación** (`shared/ui/aviso.ts`: el servicio `Avisos` y el componente `<app-aviso>` en el Layout, arriba de la barra de abajo). Hallazgo de la prueba manual (T20).
  *Motivo:* con las variantes y las fotos guardándose sin botón, la dueña no sabía si el cambio había quedado guardado. El aviso va fijo abajo para verse aunque haya bajado en la pantalla, y dura 3 segundos.
- **Los errores del backend se leen con `core/api/errores.ts`** (`mensajeDeError` y `erroresPorCampo`), en todas las pantallas (T13).
  *Motivo:* los 4xx traen en `detail` un mensaje para mostrar tal cual; los 5xx o la falta de conexión muestran un mensaje genérico (nunca el detalle técnico).
- **El listado de prendas usa un orden fijo (`actualizadoEn` desc, `id` desc) e ignora `sort`** (T12), con tamaño 20 y máximo 50 (`spring.data.web.pageable.max-page-size`). Se resuelve siempre en 3 consultas (la página con la categoría, el stock y las portadas), y un test lo verifica.
  *Motivo:* evita una lista blanca de campos ordenables y el problema N+1. Las colecciones no van en el `@EntityGraph` del listado porque Hibernate no puede paginar en la base con un JOIN a colecciones.

## 2026-12-14: Planificación de la 002 (gestión de catálogo)

Detalle en `specs/002-gestion-catalogo/spec.md`.
- **La entidad principal se llama `Prenda`, no `Producto`** (tabla `prenda`, `PrendaService`, `foto_prenda`). Esto reemplaza los ejemplos con `Producto` de la planificación inicial y de la constitution §3, que ya se corrigieron.
  *Motivo:* decisión del usuario. Es la palabra del negocio: Blest vende prendas.
- **Modelo:**
  - `Categoria`, `Talle` (con orden) y `Color` (con hex) son listas que la dueña administra.
  - Cada `Prenda` tiene una categoría, un precio y un estado activa/inactiva.
  - Cada `Variante` es una combinación talle + color con su propio stock.
  - Cada `FotoPrenda` tiene un orden; hasta 8 por prenda, y la primera es la portada.
  *Motivo:* es el modelo habitual en ropa. El stock por talle + color es lo que se vende de verdad.
- **Categorías en una lista plana**, sin subcategorías. Se cargan desde el arranque: tops, pantalones, jeans, shorts, minis, vestidos, buzos/camperas y bodys. Talles y colores también arrancan con una lista inicial.
- **El precio va en la prenda, en pesos enteros** (sin centavos). El precio de costo va al backlog.
- **Una prenda se desactiva en vez de borrarse.** El borrado es físico y solo para prendas inactivas, con confirmación; desde la 005, además, solo si nunca se vendió (*motivo:* que un toque accidental en el celular no borre una prenda que está a la venta). Para estar activa necesita al menos 1 foto y 1 variante.
- **Categorías, talles y colores no se pueden borrar si están en uso.** Renombrarlos sí se puede.
- **El stock se edita directo**, sin historial de movimientos.
  *Motivo:* simple primero. Si hace falta trazabilidad, se suma con las ventas (005).
- **Fotos en JPEG comprimido con `ImageIO`** (máximo 1600 px más una miniatura). La constitution §7 ya no pide WebP.
  *Motivo:* escribir WebP en Java necesita librerías con código nativo, y eso complica el CI y el deploy. En la Fase 6, el proveedor en la nube entrega WebP o AVIF solo, según el navegador.
- **La interfaz de las fotos se llama `FotoStorage`** (implementación `FotoStorageLocal`). Reemplaza el nombre `ImageStorageService` de la planificación inicial.
  *Motivo:* sigue la convención de dominio en español con el concepto técnico en inglés, como `PrendaService`.

## 2026-12-14: Cierre de la 001 y forma de trabajo

- **Las pantallas se prueban con el modo celular del navegador (DevTools, 360 px), no en un celular real.** Se corrigió el DoD de la constitution (§6).
  *Motivo:* decisión del usuario. Para este proyecto alcanza con el modo celular. Riesgo aceptado: el teclado virtual, el tacto y la cámara reales no se prueban.
- **La identidad visual la definimos nosotros, sin esperar a la dueña.** Ella pide ajustes después, si hacen falta.
  *Motivo:* ahora no se puede hablar con ella, y con los tokens en `@theme` cambiar los colores después es barato.
- **Los apuntes de `docs/learning/` se numeran en orden de aprendizaje (`NN-tema.md`)** y se listan en `docs/learning/README.md`. Está en `profesor.md` y en `CLAUDE.md`.
  *Motivo:* tenerlos ordenados para repasar.
- **Los apuntes tienen un máximo de 400 líneas, sin glosario ni "Para profundizar"** (está en `profesor.md`). Se sacaron esas dos secciones de todos los apuntes existentes.
  *Motivo:* el usuario los lee completos. Los de la 002 llegaron a 700-800 líneas y le consumen demasiado tiempo. El largo que le sirve es el de los primeros apuntes (Flyway, JWT, interceptor, GitHub Actions), sin perder profundidad.
- **Los conceptos de la 002 se explicaron de antemano** (apuntes 14 a 20), a pedido del usuario, como material de repaso. No se le preguntó cuáles ya dominaba.
- **GitHub borra solo las ramas mergeadas** (*Automatically delete head branches*, activado por el usuario). Solo actúa en los merges nuevos; las ramas viejas se borran a mano.

## 2026-12-11: `dev` deja de ser el profile por defecto (revierte una decisión de la Fase 0)

- **Se quitó `spring.profiles.default: dev`.** Ahora `dev` lo activan solo `./mvnw spring-boot:run` (desde la configuración del `spring-boot-maven-plugin`) y los tests (`src/test/resources/application.properties`). El `.jar` no hereda ninguna de las dos cosas.
  *Motivo (code review de la 001):* `application-dev.yml` tiene una clave JWT y una admin de prueba, a la vista en el repo público. Con `dev` por defecto, un deploy que se olvidara de `SPRING_PROFILES_ACTIVE` arrancaba con esa clave, y cualquiera podía fabricar pulseras válidas. Ahora un `.jar` sin profile no arranca (le falta `DB_URL`). Comprobado a mano.
  *Para la Fase 6:* producción usa `SPRING_PROFILES_ACTIVE=prod`, un `application-prod.yml` sin valores de reserva y los secretos reales por variables de entorno.

## 2026-12-11: Estrategia de diseño visual

- **La identidad visual se define temprano y el pulido fino va al final.** Antes de la feature 003 (catálogo público) hay una tarea de identidad visual: paleta real, tipografía y logo en el `@theme`, más componentes base en `shared/ui/`. Las animaciones y los detalles se dejan para el final.
  *Motivo:* los colores de hoy son provisorios. Si cada pantalla se arma sobre ellos, después hay que retocarlas todas. Pulir pantallas que todavía van a cambiar (como el panel placeholder) es tiempo perdido. Con tokens en `@theme` y componentes reutilizables, cambiar el estilo es tocar un solo lugar.

## 2026-12-11: Plan de la feature 001 (auth admin)

Detalle en `specs/001-auth-admin/plan.md`.
- **JWT con `spring-boot-starter-security-oauth2-resource-server`** (incluye `spring-boot-starter-security`), más `spring-boot-starter-security-test` para los tests. Firma HS256 con la clave de `JWT_SECRET`.
  *Motivo:* es la herramienta oficial de Spring. Trae hecho el filtro que valida el token, así que hay menos código de seguridad escrito a mano, y no suma librerías de terceros (como jjwt).
- **El frontend guarda el token en `localStorage`.**
  *Motivo:* sobrevive a recargar y a cerrar la pestaña, algo habitual en el celular. El vencimiento de 8 h lo controla el token. Riesgo aceptado: XSS, mitigado por el escape por defecto de Angular.
- **La admin se crea al arrancar la app** desde `ADMIN_EMAIL` y `ADMIN_PASSWORD`, solo si no existe ninguna (no con un `INSERT` en Flyway).
  *Motivo:* ni la contraseña ni su hash pueden quedar en el repo público.
- **Logout = el frontend borra el token**, sin lista negra en el servidor.
  *Motivo:* es lo que pide la spec. El riesgo de un token copiado queda acotado a 8 h y hay una sola usuaria.
- **`/admin/login` no se enlaza desde el catálogo y lleva `noindex`.** No se intenta esconder la URL.
  *Motivo:* esconder no es seguridad. La protección real es la contraseña más el backend.
- **En dev se usa el proxy de Angular** (`/api` → `localhost:8080`) en vez de configurar CORS.
- **Se corrigió la constitution §3:** `POST /api/auth/login` es público; antes decía que `/api/auth/**` requería JWT, lo que hacía imposible loguearse.
- **El límite de intentos de login va al backlog**, para antes del deploy.
- **Los tests de integración terminan en `IntegrationTest`**, no en `IT`.
  *Motivo:* surefire (el que corre los tests en `verify`) solo toma `*Test`/`*Tests`. Los `*IT` necesitan el plugin failsafe, que no tenemos. Sumarlo agrega configuración sin beneficio real en este proyecto.
- **`TestcontainersConfiguration` pasa a ser `public`**, para que la puedan importar los tests de todos los paquetes.
- **Bean `Clock` (`shared/config/ClockConfig`)**: el código pide la hora a un `Clock` inyectado en vez de llamar a `Instant.now()`.
  *Motivo:* en los tests se usa un reloj fijo y se puede comprobar el vencimiento exacto del token (8 h). No estaba en el plan; se sumó en la T07.
- **El login hace una comparación BCrypt "de mentira" cuando el email no existe.**
  *Motivo:* que ese caso tarde lo mismo que una contraseña incorrecta, para no revelar qué emails tienen cuenta (ataque de tiempo).
- **Frontend de auth:** `core/auth/auth.ts` (clase `Auth`, con `@Service()`), `auth-interceptor.ts` y `auth-guard.ts`, siguiendo la convención sin sufijos de `frontend/CLAUDE.md`. `estaLogueada()` es un método y no un `computed`, porque depende de la hora actual, que no es un signal.
- **El guard agrega `?expirada=1`** si encuentra un token vencido, así el login muestra "Tu sesión expiró" también al volver al panel con una sesión vieja (CA-5), no solo cuando el interceptor recibe un 401.
- **Helper de tests `src/testing/jwt-de-prueba.ts`:** arma JWT con un contenido real y una firma inventada. Alcanza porque el frontend solo LEE el `exp`; la firma la valida el backend.
- **Los errores de validación devuelven un `ProblemDetail` con la propiedad `errores`** (`{campo: mensaje}`), para que el frontend marque cada campo (CA-3).

## 2026-12-11: Protección de las ramas `develop` y `main`

- **Se exigen los checks del CI** (`Backend (Spring Boot)` y `Frontend (Angular)`) para mergear en `develop` y en `main`, y **no se exige aprobación de review**.
  *Motivo:* el proyecto tiene un solo desarrollador y GitHub no deja aprobar tu propio PR, así que la aprobación obligatoria bloqueaba todo y no protegía nada. Lo que realmente importa es "no se mergea con el CI en rojo".
- **Cada tema nuevo va en una rama nueva desde `develop`**, nunca en una rama ya mergeada.
  *Motivo:* reusar `docs/cierre-fase-0` después del PR #2 generó un PR #3 con un título engañoso.

## 2026-12-11: CI con GitHub Actions

- **El workflow `.github/workflows/ci.yml`** corre en PRs y pushes a `develop` y `main`, con dos jobs en paralelo: `backend` (`./mvnw -B verify`, Java 21) y `frontend` (`npm ci`, tests, build, Node 24).
- **Sin filtros `paths` por ahora:** los dos jobs corren siempre.
  *Motivo:* si un workflow requerido se saltea, el PR queda trabado en "Pending". En un repo público los minutos son gratis.
- **`backend/mvnw` se versiona como ejecutable (100755).**
  *Motivo:* el CI corre en Linux y sin ese permiso falla con `Permission denied`.

## 2026-12-11: Mobile-first en toda la app

- **Toda la aplicación es mobile-first, incluido el panel admin**: se diseña para 360 px y el escritorio es una mejora progresiva. Las reglas concretas (táctil, listados como tarjetas, imágenes optimizadas, Lighthouse mobile ≥ 90) están en `specs/constitution.md` §7 y se suman a la definición de terminado.
  *Motivo:* tanto la dueña como las clientas usan casi siempre el celular. Es el requisito más importante de la app.
- **Tailwind v4** (configuración CSS-first con `@theme`, sin `tailwind.config.js`).
  *Motivo:* es la versión actual. Ojo: muchos tutoriales todavía explican la v3.

## 2026-12-11: Setup del backend (Fase 0)

- **Spring Boot 4.2.0** (la última estable), generado con Initializr. En el `pom.xml` la versión va sin `.RELEASE`, que es solo el id que usa Initializr.
- **Postgres 18 (`postgres:18-alpine`)** en Docker y en Testcontainers, con la versión fijada y nunca `latest`.
  *Motivo:* builds reproducibles; que el CI no cambie solo cuando sale una versión nueva.
- **El Postgres de Docker se expone en el puerto 5433 del host.**
  *Motivo:* el 5432 lo ocupa un PostgreSQL 18 instalado como servicio de Windows. Con 5433 no hay conflicto y no hace falta tocar esa instalación.
- **Configuración en YAML con profiles:** `application.yml` para lo común y `application-dev.yml` para local. `dev` era el profile por defecto (revertido el 2026-12-11, ver la entrada de arriba). Los secretos van por variables de entorno.
- **Spring Security no entra en la Fase 0**, se agrega en la feature 001.
  *Motivo:* al agregarlo bloquea todos los endpoints por defecto.

## 2026-12-10: Flujo de ramas y auth

- **Ramas:** `main` = producción, `develop` = desarrollo, una rama `feature/<nnn-nombre>` por feature que sale de `develop` y vuelve por PR. Detalle en `specs/constitution.md`.
  *Motivo:* separar lo publicado de lo que está en desarrollo y practicar un flujo de trabajo profesional.
- **Repositorio en GitHub** desde el inicio.
  *Motivo:* portfolio, CI y PRs.
- **Auth:** el usuario admin se identifica con su **email**, y la sesión dura **8 horas**.
  *Motivo:* el email es más natural y único; con 8 horas alcanza para una jornada de trabajo.

## 2026-12-10: Planificación inicial

- **Alcance:** app de gestión de stock + catálogo público. **Sin pagos online ni carrito**: la compra se cierra por WhatsApp.
  *Motivo:* resolver el problema real (controlar el stock y mostrar qué hay disponible) sin la complejidad de un e-commerce.
- **Usuarios:** un único usuario ADMIN (la dueña). Las clientas navegan sin cuenta.
  *Motivo:* es lo que necesita el negocio hoy; los roles complican sin aportar.
- **MVP:** auth admin · gestión de catálogo (categorías, prendas, variantes talle+color, fotos) · catálogo público con filtros · botón de WhatsApp con mensaje prearmado · registro de ventas que descuenta stock · dashboard con alertas de stock bajo.
- **Stack:** Java 21 LTS + Spring Boot 4.x · Angular (última versión, standalone + signals) · PostgreSQL · Flyway · Spring Security + JWT · Tailwind CSS · Testcontainers.
  *Motivo:* es el stack que el usuario conoce y quiere reforzar para conseguir trabajo. Java 21 porque ya está instalada y es la LTS más usada en la industria.
- **Repositorio:** monorepo con `backend/` y `frontend/`.
  *Motivo:* un solo repo para el portfolio, las specs compartidas y un CI único.
- **Metodología:** SDD manual con Claude Code, con `specs/<nnn-nombre>/{spec.md, plan.md, tasks.md}` y este `MEMORY.md`.
  *Motivo:* es la convención que el usuario aprendió en el curso de MoureDev y coincide con la de GitHub Spec Kit.
- **Idioma del dominio:** español para tablas, columnas, entidades y DTOs (`Producto`, `Variante`, `Venta`). Los sufijos técnicos quedan en inglés (`ProductoService`, `VarianteRepository`). Sin tildes ni ñ en los identificadores.
  *Motivo:* le resulta más natural al usuario y lo acerca al lenguaje del negocio.
- **Imágenes:** detrás de la interfaz `ImageStorageService`. En desarrollo se guardan en disco local; el proveedor en la nube (ej. Cloudinary) se elige junto con el deploy.
  *Motivo:* no atarse a un proveedor antes de decidir el hosting.
- **Deploy:** se decide más adelante (Fase 6). Mientras tanto se trabaja local con Docker.

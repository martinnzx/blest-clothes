# MEMORY: decisiones vigentes

Solo lo que vale **hoy**, por tema, con la fecha en que se decidió y su motivo. Las reglas y convenciones generales están en `specs/constitution.md`.

- **Decisión nueva:** va en su tema, con fecha y motivo.
- **Si reemplaza a otra:** acá queda solo la nueva, y la anterior se copia a `specs/historial.md`.
- **El detalle y lo descartado** están en el historial y en la carpeta de cada feature.

## Producto
- **Sin pagos online ni carrito:** la compra se cierra por WhatsApp (2026-12-10).
  *Motivo:* resolver el problema real sin la complejidad de un e-commerce.
- **Una sola usuaria admin, la dueña.** Las clientas navegan sin cuenta (2026-12-10).
  *Motivo:* es lo que necesita el negocio hoy.
- **La 009 (mejoras de ventas) va antes que la 008, la 007 y el deploy, y completa el MVP** (2026-12-28).
  *Motivo:* decisión del usuario.
- **El deploy es el último paso** (2026-12-22).
  *Motivo:* el usuario quiere tomarse el tiempo de aprenderlo.

## Prendas, variantes y stock
- **La entidad se llama `Prenda`, no `Producto`** (2026-12-14).
  *Motivo:* es la palabra del negocio.
- **El stock es de la variante (talle + color)** (2026-12-14). Las categorías son una lista plana. Categorías, talles y colores los administra la dueña, y no se borran si están en uso.
- **El precio va en la prenda, en pesos enteros** (2026-12-14). En el request es `BigDecimal` con `@Digits`, y en la pantalla el punto vale solo como separador de miles.
  *Motivo:* con `Integer`, Jackson convertía `1500.5` en `1500` sin avisar, y borrar los puntos convertía "1500.50" en $150.050.
- **Una prenda se desactiva en vez de borrarse** (2026-12-14). Para estar activa necesita 1 foto y 1 variante. Solo se borra si está inactiva y nunca se vendió.
  *Motivo:* que un toque accidental no borre algo que está a la venta.
- **Una variante vendida no se puede quitar: queda con stock 0** (2026-12-21).
  *Motivo:* al anular la venta tiene que haber a dónde devolver el stock.
- **No hay historial de movimientos de stock** (2026-12-14, confirmado el 2026-12-21). Al bajarlo a mano, un aviso pregunta si fue una venta.
  *Motivo:* registrar la venta y además bajar el stock descuenta dos veces. Guardar los movimientos suma una tabla y un paso a cada cambio.
- **El stock del panel se guarda solo, 1,5 s después del último toque y al salir** (2026-12-22). De cada talle viaja un pedido por vez, con `keepalive`.
  *Motivo:* en iPhone los botones no reciben el foco, así que guardar al salir de la fila no funciona. Con dos pedidos a la vez, el backend rechazaría el segundo.
- **Editar el stock manda también el que la dueña veía al cambiarlo (`stockAnterior`)**, y el backend responde 409 si ya cambió (2026-12-21). Ese número se conserva aunque la pantalla ya haya traído uno más nuevo.
  *Motivo:* sin eso, una pantalla vieja pisa el descuento de una venta. El bloqueo ordena los pedidos, pero no detecta el dato viejo.
- **Toda escritura sobre una prenda la bloquea primero** (`PrendaRepository.bloquear`, `FOR UPDATE`) (2026-12-17).
  *Motivo:* las reglas se leen y después se escriben, y un doble toque podía pasar las dos veces. Se eligió pesimista y no `@Version` porque con una sola admin casi no hay espera.
- **Un dato elegido que ya no existe (por ejemplo, la categoría) responde 409** (2026-12-17).
  *Motivo:* la pantalla quedó vieja; no es un error de validación.

## Ventas y dashboard
- **El total de una venta se puede cambiar a mano, y el medio de pago es opcional** (2026-12-21).
  *Motivo:* el registro tiene que coincidir con lo que se cobró, también con descuento, sin sumar pasos.
- **La fecha es hoy por defecto; puede ser anterior (desde el 1/1/2020) y nunca futura** (2026-12-21). El stock baja al cargar la venta, no en esa fecha.
  *Motivo:* la dueña puede cargarla otro día. El mínimo evita que un año con dos cifras se guarde como 0026.
- **Las ventas bloquean las prendas siempre por id ascendente** (2026-12-21).
  *Motivo:* evita que dos ventas se traben entre sí.
- **Cada venta lleva una clave de idempotencia, un UUID con índice único** (2026-12-21).
  *Motivo:* reintentar después de un corte no puede registrarla dos veces.
- **Una venta enviada no se edita hasta saber si se registró** (2026-12-21). Si el resultado es incierto, queda en `localStorage` y solo se reenvía el mismo pedido con la misma clave.
  *Motivo:* editar y reintentar podía duplicarla, y el celular puede descartar la pestaña al pasar a WhatsApp.
- **Una venta guarda el nombre, el talle, el color y el precio del momento, pero muestra la foto actual de la prenda** (2026-12-23).
  *Motivo:* la foto solo ayuda a reconocerla.
- **Una venta anulada sigue mostrando el medio de pago** (2026-12-23).
  *Motivo:* sirve para saber cómo devolver la plata.
- **Stock bajo es 2 unidades o menos por variante, solo de prendas activas** (2026-12-22). Primero van las que tienen 1 o 2, y después las agotadas.
  *Motivo:* coincide con el aviso del catálogo, y las agotadas viejas taparían lo que se puede reponer a tiempo.
- **Las más vendidas son las 5 primeras del mes, por unidades** (2026-12-22).
  *Motivo:* con el total cambiado a mano, no se sabe cuánta plata dejó cada prenda.
- **El dashboard es un solo endpoint (`GET /api/admin/dashboard`), calculado en el momento** (2026-12-22).
  *Motivo:* un solo estado de carga y de error.
- **Una pantalla con datos que se cambian en otra se recarga cuando ese cambio termina, no solo al entrar** (2026-12-22). `PrendasApi` y `VentasApi` avisan con `cambios`. El inicio también se recarga al volver de otra app y, si falla, conserva los datos con un aviso.
  *Motivo:* el pedido puede seguir viajando cuando la dueña ya cambió de pantalla.

## Catálogo público
- **Nunca muestra el número de stock**, solo si hay y el aviso `ULTIMA_UNIDAD` (1) o `ULTIMAS_UNIDADES` (2) (2026-12-18).
  *Motivo:* el inventario no queda a la vista de la competencia.
- **Las prendas sin stock siguen visibles, al final, con la etiqueta "Sin stock"** (2026-12-18). Los filtros de talle y color cuentan solo variantes con stock.
  *Motivo:* no se rompen los links compartidos, y la clienta puede preguntar si vuelve a entrar.
- **El inicio (`/`) y el catálogo (`/prendas`) son pantallas separadas** (2026-12-22).
  *Motivo:* lo propuso el usuario; con la barra de abajo, cada una tiene su lugar.
- **La grilla va en 2 columnas desde el celular** (2026-12-18), de a 12 prendas con "Ver más". Es la única excepción a "una columna por defecto".
  *Motivo:* con una columna se ven muy pocas prendas, y el scroll infinito pierde la posición al volver.
- **Las categorías del inicio son las cuatro con más prendas activas, con la foto de la más nueva** (2026-12-22), con prioridad para las que tienen stock.
  *Motivo:* se renuevan solas, sin que la dueña cargue nada.
- **La portada es fija y provisoria, y lleva solo el título** (2026-12-23). La foto, el texto y la categoría están en `features/catalogo/portada.ts`, hasta la 008.
- **El número y los textos de WhatsApp están en `features/catalogo/whatsapp.ts`** (2026-12-21).
  *Motivo:* casi nunca cambian y no son secretos.
- **El mensaje de WhatsApp lleva lo que la clienta eligió, y nunca la obliga a elegir** (2026-12-21). Sin stock dice "Consultar si vuelve a entrar". En la prenda, el botón reemplaza a la barra de abajo.
  *Motivo:* con dos botones a la vista podría usar el general y mandar el mensaje sin la prenda.
- **Un id inválido en la URL se trata como una prenda que no existe, sin llamar al backend** (`idDeUrl`) (2026-12-18).

## Navegación y panel
- **Los filtros, el período y las pestañas viven en la URL** (2026-12-18, y en el panel desde el 2026-12-22).
  *Motivo:* recargar, volver o compartir el link los conserva.
- **"Volver" es el Atrás del navegador si se entró desde la lista; si no, un link** (2026-12-23). Lo dice una marca en el historial: `DESDE_UNA_TARJETA` en el catálogo y `DESDE_LA_LISTA` en el panel.
  *Motivo:* conserva los filtros y el scroll, y nunca saca a nadie del sitio.
- **Con una hoja abierta, el Atrás cierra solo la hoja** (`atrasCierraHoja`) (2026-12-23).
  *Motivo:* en el iPhone cerraba la hoja y además cambiaba de pantalla.
- **Las confirmaciones usan una hoja propia (`Confirmacion`, con `<dialog>` nativo), nunca `window.confirm`** (2026-12-22). Si se cambia de pantalla con una abierta, la respuesta es "no".
  *Motivo:* queda al alcance del pulgar, y nunca se borra algo sin que la dueña lo haya tocado.
- **Todo lo que se guarda al instante muestra un aviso** (2026-12-17). `Avisos.mostrarError` queda hasta que se cierra (2026-12-21).
  *Motivo:* sin botón "Guardar", la dueña no sabía si el cambio había quedado.
- **Lo que termina cuando la dueña ya está en otra pantalla avisa, pero no la mueve de ahí** (2026-12-23).
  *Motivo:* podía sacarla de una venta a medio cargar.
- **"Salir" es un ícono en el encabezado, con confirmación** (2026-12-22). La flecha para volver se queda (2026-12-23).
  *Motivo:* no tocarlo sin querer. El iPhone no tiene botón Atrás.
- **En una prenda del panel, el orden es fotos, visibilidad, stock y datos** (2026-12-22).
  *Motivo:* el stock es lo que más se toca.
- **Categorías, Talles y Colores son un solo componente, `ListaEditable`, en pestañas** (2026-12-22).
  *Motivo:* el comportamiento es idéntico, y hay un toque menos.
- **Con el teclado del celular abierto, lo fijo de abajo se esconde** (`Teclado`, que mide el alto visible y no el foco) (2026-12-23).
  *Motivo:* quedaba flotando, y en Android se puede cerrar el teclado con el campo todavía enfocado.
- **"Buscar" enfoca un campo provisorio mientras abre el catálogo** (`catalogo/buscador.ts`) (2026-12-23).
  *Motivo:* iOS solo abre el teclado si algo recibe el foco en el mismo toque.

## Diseño
- **La paleta es "Bordó satinado"** (2026-12-17): marca `#6B1530`, fondo `#FBF7F5`, tinta `#1C1215`. Los tokens están en `styles.css`, que borra la paleta de Tailwind.
  *Motivo:* sale del Instagram de la marca, y así no se cuela un color ajeno.
- **La foto hace el diseño y el resto es neutro** (2026-12-22). La referencia es el catálogo de Enbabia, con rasgos de Cataleia. La cinta y la barra van en `tinta`, sin fondos rosas ni pie de página.
  *Motivo:* al usuario la app le parecía genérica y no quiere que parezca hecha por IA.
- **Letras:** Gloock solo en el logo, Bodoni Moda cursiva en la portada y los títulos, y Jost en todo lo demás, incluidos nombres y precios (2026-12-22). Se sirven desde el sitio, con `@fontsource`.
  *Motivo:* sin pedidos a Google Fonts.
- **El diseño aprobado está en un lienzo** (2026-12-22): [catálogo en celular](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-f), [en computadora](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-compu) y [panel](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-panel). Lo que cambió al implementarlo está en `specs/rediseno-visual/tasks.md`.
- **Una pantalla nueva se dibuja antes de la spec, con fotos reales de Blest** (2026-12-22). Esas fotos no van al repo.
  *Motivo:* lo que no está dibujado, el implementador lo tendría que improvisar, y con prendas dibujadas no se puede juzgar un diseño.
- **Los componentes base van como atributos sobre elementos nativos** (`<button appBoton>`), y solo se les suman clases de ubicación (2026-12-17). Si hace falta otro aspecto, se agrega una variante.
  *Motivo:* siguen siendo botones e inputs de verdad, y el orden de las clases de Tailwind que compiten no se controla.

## Fotos
- **JPEG con `ImageIO`, en tres tamaños:** 1600 px, mediana de 800 (catálogo) y miniatura de 400 (panel) (2026-12-14; la mediana, 2026-12-22).
  *Motivo:* escribir WebP en Java necesita código nativo. En el deploy, la nube entrega WebP o AVIF.
- **El backend acepta solo JPEG y PNG; el navegador convierte y achica antes de subir** (`AchicarImagen`) (2026-12-17). El backend no aplica la orientación EXIF, porque el navegador ya la endereza.
- **Se rechazan imágenes de más de 250 millones de píxeles** (2026-12-17).
  *Motivo:* una "bomba" se comería la memoria.
- **Los archivos pasan por la interfaz `FotoStorage`, y la API devuelve URLs, no claves** (2026-12-14).
  *Motivo:* pasar a la nube cambia un solo lugar.
- **Los archivos se sincronizan con la transacción** (`DespuesDeTransaccion`) (2026-12-17).
  *Motivo:* nunca queda una foto en la base sin archivo.
- **Las fotos se cachean por un año, `immutable`** (2026-12-17).
  *Motivo:* el nombre es un UUID, así que su contenido nunca cambia.

## Backend y datos
- **JWT con el resource server de Spring, HS256 y 8 horas** (2026-12-11; las 8 horas, confirmadas el 2026-12-23).
  *Motivo:* es la herramienta oficial, sin librerías de terceros. Se evaluó una sesión de 30 días y se descartó.
- **El token va en `localStorage`, y salir es borrarlo** (2026-12-11).
  *Motivo:* sobrevive a cerrar la pestaña. El riesgo de XSS se acepta, y un token copiado dura como mucho 8 horas.
- **La admin se crea al arrancar, desde variables de entorno, si no hay ninguna** (2026-12-11).
  *Motivo:* ni la contraseña ni su hash quedan en el repo público.
- **El login compara un BCrypt de mentira si el email no existe** (2026-12-11).
  *Motivo:* que el tiempo de respuesta no revele qué emails tienen cuenta.
- **`/admin/login` lleva `noindex` y no se enlaza, pero no se esconde** (2026-12-11).
  *Motivo:* esconder no es seguridad.
- **No hay profile por defecto** (2026-12-11).
  *Motivo:* un deploy sin `SPRING_PROFILES_ACTIVE` arrancaba con la clave JWT de desarrollo, que es pública.
- **La hora se pide a un `Clock` inyectado** (2026-12-11).
  *Motivo:* los tests usan un reloj fijo.
- **Los errores de validación traen `errores` (`{campo: mensaje}`), y los 4xx, un `detail` para mostrar tal cual** (2026-12-11).
- **Variantes y fotos van en un `Set` con `@OrderBy`** (2026-12-17).
  *Motivo:* Hibernate no puede traer dos `List` a la vez.
- **Los listados del panel tienen un orden fijo e ignoran `sort`, con un máximo de 50 por página** (2026-12-17). El de prendas se resuelve siempre en 3 consultas.
  *Motivo:* evita una lista blanca de campos y el problema N+1.

## Infraestructura
- **Postgres 18, con la versión fijada, en el puerto 5433** (2026-12-11).
  *Motivo:* el 5432 lo ocupa un PostgreSQL instalado en Windows.
- **En desarrollo se usa el proxy de Angular en vez de CORS** (2026-12-11).
- **El CI corre siempre los dos jobs, sin filtros `paths`** (2026-12-11).
  *Motivo:* si un check requerido se saltea, el PR queda trabado.
- **`develop` y `main` exigen el CI en verde y no exigen aprobación** (2026-12-11).
  *Motivo:* hay un solo desarrollador, y GitHub no deja aprobar el PR propio.
- **GitHub borra solo las ramas mergeadas** (2026-12-14).

## Forma de trabajo
Los roles y los pasos están en `AGENTS.md`. Acá va el porqué.
- **Claude Code planifica y revisa, Antigravity implementa** (2026-12-21).
  *Motivo:* cuidar los límites de uso de las dos suscripciones. Además, quien no escribió el código encuentra más errores.
- **Los conceptos nuevos se explican en el chat, antes de cada tarea** (2026-12-17). El `profesor` queda para temas grandes.
  *Motivo:* es más ágil, y la explicación queda pegada al código.
- **Las specs y los planes cubren lo que falla a mitad de camino** (2026-12-21).
  *Motivo:* de ahí salieron casi todos los hallazgos de la 005, y algunos podían duplicar ventas.
- **Se prueba en DevTools a 360 px en cada tarea, y en el iPhone del usuario al cerrar cada feature con pantallas** (2026-12-28).
  *Motivo:* en la 006 y en el rediseño, el celular real mostró fallas que DevTools no mostraba.
- **Un commit por tarea, propuesto por quien la hizo y con el sí del usuario** (2026-12-28).
  *Motivo:* el historial queda claro, y cada tarea se puede revertir sola.
- **`MEMORY.md` guarda solo lo vigente, y lo anterior va a `specs/historial.md`** (2026-12-28).
  *Motivo:* leer todas las decisiones en cada sesión gastaba mucho contexto, y varias ya estaban reemplazadas.

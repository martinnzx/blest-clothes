# Spec: Rediseño visual

**Estado:** ✅ aprobada (2026-12-22) · **Rama:** `feature/rediseno-visual`

## Objetivo
Que Blest se vea como la marca que es (joven, coqueta y cercana) y no como una app genérica. La foto hace el diseño y el resto es neutro. Cambia la estética de toda la app, el catálogo y el panel, con **la misma paleta de colores**.

Además del aspecto, cambian algunas cosas de uso que salieron al diseñar: el catálogo gana una pantalla de inicio, las clientas tienen una barra fija abajo y el inicio del panel arranca por lo vendido hoy.

## El diseño
Está aprobado en el lienzo https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb:

| Página del lienzo | Qué tiene |
|---|---|
| [Versión F](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-f) | catálogo en el celular: inicio, catálogo, filtros y prenda |
| [Catálogo en computadora](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-compu) | las mismas pantallas desde 1024 px |
| [Panel en el celular](https://claude.ai/artifact/KVkpYX5gnYh9u3CSvd6BFb#page-panel) | todas las pantallas del panel |

Las demás páginas del lienzo son opciones descartadas o ya incorporadas: no se implementan. Los motivos de cada decisión están en `MEMORY.md` (2026-12-22).

**El lienzo define cómo se ve; esta spec, cómo funciona.** Si se contradicen, vale la spec.

## Actores
- **Clienta (visitante):** ve el catálogo nuevo, sin login.
- **Dueña (admin):** ve el panel nuevo. No tiene que cargar nada extra.

## Alcance
**Entra**
1. El estilo nuevo en toda la app: letras, fotos, barras, encabezados y hojas que suben desde abajo.
2. La pantalla de inicio del catálogo, con la portada, las categorías con foto y las recién llegadas.
3. El catálogo y la prenda, en el celular y en la computadora.
4. Todas las pantallas del panel, incluido el login.
5. Dos datos nuevos en el backend: las categorías del inicio con su foto, y la foto de cada prenda en el detalle de una venta.

**No entra:** ver "Fuera de alcance".

## Historias de usuario

### HU-1: Un estilo propio
**Como** dueña **quiero** que la app se parezca a mi marca **para** que las clientas la reconozcan.

- **CA-1:** **Dado** cualquier pantalla, **cuando** la miro, **entonces** el logo está en Gloock; la portada y los títulos de sección, en Bodoni Moda cursiva; y todo lo demás en Jost, incluidos los nombres de las prendas y los precios.
- **CA-2:** Los colores son los tokens actuales del `@theme`. No hay bloques con fondo rosa ni colores sueltos en las pantallas. La barra de abajo y la cinta de avisos van en `tinta`; los botones y lo seleccionado, en `marca`.
- **CA-3:** **Dado** un texto sobre una foto, **cuando** la foto es muy clara, **entonces** se lee igual: contraste de 3:1 en los textos de 24 px o más, y de 4,5:1 en los más chicos, calculado sobre una foto blanca.
- **CA-4:** **Dado** una prenda sin foto en una pantalla del panel, **cuando** la miro, **entonces** veo un lugar neutro del mismo tamaño que la foto, sin que se corra el resto.
- **CA-5:** Las fotos se ven nítidas en un celular actual, tanto en la grilla como en las categorías y en la prenda.

### HU-2: El inicio del catálogo
**Como** clienta **quiero** una entrada que me muestre lo mejor de Blest **para** tener ganas de seguir mirando.

- **CA-6:** **Dado** que entro a `/`, **cuando** carga, **entonces** veo en este orden: la cinta "Envíos a todo el país. Comprás por WhatsApp", el logo, la portada, las categorías con foto, "Recién llegadas" y "Ver todo el catálogo". No hay pie de página.
- **CA-7:** **Dado** la portada, **cuando** la toco, **entonces** se abre el catálogo filtrado por la categoría a la que apunta (RN-1). Se ve apenas entro, sin esperar al backend.
- **CA-8:** **Dado** que la categoría de la portada no existe o no tiene prendas activas, **cuando** toco la portada, **entonces** se abre el catálogo sin filtros.
- **CA-9:** **Dado** que hay prendas activas, **cuando** miro las categorías, **entonces** veo hasta cuatro, cada una con su nombre y una foto (RN-2 y RN-3). Al tocar una, se abre el catálogo filtrado por ella.
- **CA-10:** **Dado** que hay menos de cuatro categorías con prendas activas, **cuando** miro el inicio, **entonces** veo solo esas, sin huecos: si la cantidad es impar, la última ocupa todo el ancho. Si no hay ninguna, la sección no aparece.
- **CA-11:** **Dado** "Recién llegadas", **cuando** la miro, **entonces** veo las 5 prendas activas más nuevas, con foto, nombre y precio, en una fila que se desliza. Las que no tienen stock van al final, con la etiqueta "Sin stock", igual que en el catálogo. Al tocar una, se abre.
- **CA-12:** **Dado** que las categorías o las recién llegadas no cargan, **cuando** miro el inicio, **entonces** la portada y la barra siguen funcionando, y en lugar de lo que falta veo un mensaje con "Reintentar".
- **CA-13:** **Dado** que todavía no hay prendas activas, **cuando** entro, **entonces** veo la portada y el mensaje "Todavía no hay prendas para mostrar", sin secciones vacías.

### HU-3: Moverse por el catálogo
**Como** clienta **quiero** tener todo a mano con el pulgar **para** no perderme.

- **CA-14:** **Dado** el inicio o el catálogo en el celular, **cuando** los miro, **entonces** abajo hay una barra fija, casi negra, con Inicio, Catálogo, Buscar y WhatsApp. La pantalla en la que estoy queda marcada, también para los lectores de pantalla.
- **CA-15:** **Dado** que toco "Buscar", **cuando** se abre el catálogo, **entonces** el buscador queda enfocado. Si ya estaba en el catálogo, sube hasta el buscador y conserva los filtros.
- **CA-16:** **Dado** que toco "WhatsApp", **cuando** se abre, **entonces** es el mensaje general de la 004 ("¡Hola! Tengo una consulta."). Reemplaza al link del pie.
- **CA-17:** **Dado** la barra, **cuando** la uso a 320 o 360 px, **entonces** los cuatro botones entran sin cortarse, miden al menos 44×44 px y no tapan el final del contenido.

### HU-4: El catálogo y los links
- **CA-18:** **Dado** que entro a `/prendas`, **cuando** carga, **entonces** veo el buscador, las categorías como pestañas que se deslizan, "Ordenar", "Filtrar" y la grilla de 2 columnas. Buscar, filtrar, ordenar y "Ver más" funcionan igual que en la 003.
- **CA-19:** **Dado** que toco "Filtrar", **cuando** se abre, **entonces** es una hoja que sube desde abajo, con los talles, los colores, "Limpiar" y "Ver prendas". Con filtros puestos, el botón muestra cuántos son.
- **CA-20:** **Dado** un link viejo con filtros (`/?categoriaId=3&orden=precio-asc`), **cuando** lo abro, **entonces** llego a `/prendas` con esos mismos filtros.
- **CA-21:** **Dado** un link a `/` con parámetros que no son filtros (los que agregan Instagram o Facebook, como `fbclid`), **cuando** lo abro, **entonces** veo el inicio.
- **CA-22:** Los links a una prenda (`/prendas/:id`), incluidos los que ya se mandaron por WhatsApp, siguen funcionando igual.

### HU-5: La prenda
- **CA-23:** **Dado** una prenda, **cuando** la abro en el celular, **entonces** veo las fotos, que se deslizan con el borde de la siguiente a la vista y puntitos que marcan cuál es, y debajo el nombre, el precio, el color, el talle, la descripción y "Hacemos envíos a todo el país". No hay miniaturas. Con una sola foto, ocupa todo el ancho y no hay puntitos.
- **CA-24:** Elegir color y talle, lo tachado, el aviso de "Última unidad" y la etiqueta "Sin stock" funcionan igual que en la 003.
- **CA-25:** **Dado** una prenda, **cuando** la miro en el celular, **entonces** en lugar de la barra hay un botón fijo "Consultar por WhatsApp" (o "Consultar si vuelve a entrar", si no tiene stock), con los mensajes de la 004. Es el único WhatsApp de la pantalla.
- **CA-26:** **Dado** que la prenda está cargando, falló o ya no está disponible, **cuando** miro la pantalla, **entonces** veo la barra normal, para poder seguir por otro lado.
- **CA-27:** **Dado** que llegué a la prenda desde el inicio o desde el catálogo, **cuando** vuelvo, **entonces** regreso a esa pantalla, en el lugar en el que estaba y con los mismos filtros. Si entré directo por un link, vuelvo al catálogo.
- **CA-28:** **Dado** el final de la prenda, **cuando** toco "Ver más" de su categoría (por ejemplo, "Ver más vestidos"), **entonces** se abre el catálogo filtrado por esa categoría.

### HU-6: El catálogo en la computadora
- **CA-29:** **Dado** una pantalla de 1024 px o más, **cuando** miro el catálogo, **entonces** no hay barra abajo: Inicio, Catálogo, Buscar y WhatsApp están en el encabezado. En una prenda, el encabezado no lleva WhatsApp.
- **CA-30:** **Dado** esa pantalla, **cuando** estoy en el inicio, **entonces** la portada va al lado de las categorías; en el catálogo, los filtros quedan a la vista a la izquierda; y en la prenda, las fotos van al lado de los datos y también se pasan con botones.
- **CA-31:** Entre 640 y 1023 px se ve la versión de celular, con más columnas en la grilla.

### HU-7: El panel, igual de cómodo
**Como** dueña **quiero** que el panel se vea como mi tienda **para** usarlo con gusto y sin buscar las cosas.

- **CA-32:** **Dado** cualquier pantalla del panel, salvo el login, **cuando** deslizo, **entonces** el encabezado queda fijo arriba, blanco y con una línea abajo que lo separa del contenido.
- **CA-33:** **Dado** el panel, **cuando** miro la barra de abajo, **entonces** es casi negra y tiene Inicio, Prendas, Ventas y Listas. Cambia CA-2 y CA-3 de la 006.
- **CA-34:** **Dado** Inicio, Prendas, Ventas o Listas, **cuando** toco el ícono de la puerta en el encabezado, **entonces** sube una hoja que pregunta "¿Salir del panel?", con "Volver" y "Salir". Solo "Salir" cierra la sesión. El ícono se anuncia como "Salir" a los lectores de pantalla.
- **CA-35:** **Dado** "Nueva venta" o "Nueva prenda", **cuando** las miro, **entonces** su botón principal reemplaza a la barra. El de la venta dice "Confirmar venta por $ …", con el total actual.
- **CA-36:** **Dado** una acción que hoy pide confirmación con el cartel del navegador (borrar una prenda, una foto o un elemento de las listas, quitar un talle y color, anular una venta o descartar una venta pendiente), **cuando** la toco, **entonces** la pregunta sube en una hoja desde abajo, con el estilo de Blest. No queda ningún `window.confirm`.

### HU-8: El inicio del panel
**Como** dueña **quiero** ver primero cómo viene el día **para** saberlo sin buscar.

- **CA-37:** **Dado** que entro al panel, **cuando** carga, **entonces** veo en este orden: "Hoy" (con la fecha, el total, la cantidad de ventas y "Nueva venta"), "Para reponer", "Ventas" con "Este mes", "Más vendidas del mes" y "Cargar una prenda". Cambia CA-1 y CA-11 de la 006.
- **CA-38:** **Dado** el total de "Hoy" o el de "Este mes", **cuando** lo toco, **entonces** se abre Ventas con ese período ya elegido.
- **CA-39:** **Dado** que los datos están cargando o fallaron, **cuando** miro el inicio, **entonces** "Nueva venta" y "Cargar una prenda" se pueden tocar igual, y nunca aparece "$ 0" si el dato no llegó.
- **CA-40:** **Dado** prendas con stock bajo, **cuando** miro "Para reponer", **entonces** veo hasta 5 en una fila de fotos que se desliza, en el mismo orden que hoy. Cada una muestra hasta dos talles y, si hay más, "y N más".
- **CA-41:** **Dado** que hay prendas o talles que no entran en la fila, **cuando** toco "Ver las N", **entonces** se ven todas con el detalle completo en la misma pantalla, y "Ver menos" vuelve a la fila. Si se ve todo, el botón no aparece. Cambia CA-6 de la 006.
- **CA-42:** Todo lo demás de la 006 sigue igual: cuándo se actualizan los datos, el aviso de datos viejos, los mensajes sin alertas o sin ventas y la etiqueta "Inactiva" en las más vendidas.

### HU-9: Prendas y stock
- **CA-43:** **Dado** la lista de prendas, **cuando** la miro, **entonces** las categorías son pestañas, y solo se marcan las inactivas ("Inactiva, no se ve en el catálogo"). La etiqueta "Activa" desaparece.
- **CA-44:** **Dado** una prenda, **cuando** la abro, **entonces** el orden es fotos, visibilidad ("Se ve en el catálogo" o "No se ve en el catálogo"), stock y datos. "Borrar prenda" va al final, y solo si está inactiva, como hoy.
- **CA-45:** **Dado** el stock, **cuando** lo miro, **entonces** está agrupado por color, y cada talle tiene −, el número (que también se puede escribir) y +. El − no baja de 0.
- **CA-46:** **Dado** que cambié un número con −, + o escribiendo, **cuando** toco "Guardar" o sigo con otra cosa, **entonces** se guarda una sola vez con el valor final, no una por cada toque. Si salgo de la pantalla sin tocar "Guardar", el cambio tampoco se pierde.
- **CA-47:** **Dado** que el guardado falla o el stock cambió mientras tanto, **cuando** termina, **entonces** veo el error en ese talle, como hoy (CA-28 de la 005). El aviso "¿Fue una venta?" aparece después de guardar un número menor.

### HU-10: Ventas
- **CA-48:** **Dado** la lista de ventas, **cuando** la miro, **entonces** están agrupadas por día: "Hoy", "Ayer" y después la fecha ("Sábado 19 de diciembre", con el año si no es el actual). Al tocar "Ver más", un día que quedó cortado no se repite.
- **CA-49:** **Dado** el detalle de una venta, **cuando** lo miro, **entonces** el título es el total, con la fecha y el medio de pago debajo, y cada prenda muestra su foto principal actual. Si está anulada, el total va tachado y dice "Anulada. El stock volvió a las prendas."
- **CA-50:** **Dado** una venta con un total distinto del calculado, o con más de una unidad de una prenda, **cuando** miro el detalle, **entonces** se siguen viendo el subtotal y el precio por unidad, como hoy.
- **CA-51:** **Dado** "Nueva venta", **cuando** toco "Agregar prenda", **entonces** se abre el buscador a pantalla completa. Al elegir un talle y color, o al volver (también con el Atrás del celular), regreso a la venta con todo lo que ya había cargado.
- **CA-52:** Lo que el lienzo no dibuja de "Nueva venta" se mantiene: la venta sin confirmar que se recupera, "Volver a confirmar", "Descartar y empezar otra", el aviso del descuento y el de la fecha anterior.

### HU-11: Listas
- **CA-53:** **Dado** "Listas", **cuando** la abro, **entonces** Categorías, Talles y Colores son pestañas de una sola pantalla, y arranca en Categorías. La pestaña queda en la dirección: recargar o volver atrás la conserva, y las direcciones actuales siguen funcionando.
- **CA-54:** **Dado** un elemento en uso, **cuando** lo quiero borrar, **entonces** veo cuántas prendas o variantes lo usan, sin pregunta previa. Si no está en uso, sube la hoja de confirmación.

### HU-12: Las hojas, y cuando algo falla
- **CA-55:** **Dado** una hoja abierta, **cuando** toco afuera, "Volver", la tecla Escape o el Atrás del celular, **entonces** se cierra sin hacer nada y sigo en la misma pantalla. Mientras está abierta, el foco queda adentro y la pantalla de atrás no se mueve. Al cerrarse, el foco vuelve al botón que la abrió.
- **CA-56:** **Dado** que confirmé una acción, **cuando** está en curso, **entonces** el botón se deshabilita para no mandarla dos veces. Si falla, veo el error y puedo reintentar.
- **CA-57:** **Dado** que recargo cualquier pantalla, **cuando** vuelve a cargar, **entonces** sigo en la misma, con los mismos filtros, período o pestaña. Las hojas arrancan cerradas.
- **CA-58:** Todas las pantallas conservan sus estados de carga, de error con "Reintentar" y de lista vacía, con el estilo nuevo.

## Reglas de negocio
- **RN-1: la portada es fija.** La foto, el título ("Noches de encaje") y el nombre de la categoría a la que lleva (Vestidos) están juntos en **un solo archivo** del frontend. La categoría se busca por nombre y no por id, porque el id puede ser otro en producción. Que la dueña la cambie desde el panel es la 008.
- **RN-2: qué categorías van en el inicio.** Las cuatro con más prendas activas. Si empatan, por nombre.
- **RN-3: qué foto lleva cada categoría.** La foto principal de su prenda activa más nueva, con prioridad para las que tienen stock. Se calcula al momento: la dueña no carga nada, y si quiere otra, cambia la foto principal de esa prenda.
- **RN-4:** los datos públicos nuevos no muestran el stock ni prendas inactivas (RN-1 y RN-2 de la 003).
- **RN-5:** las fechas ("Hoy", "Ayer" y la del inicio del panel) usan la hora de Argentina, como en la 005 y la 006.
- **RN-6:** el rediseño no cambia el cálculo del stock ni el de las ventas.
- **RN-7:** el panel, en la computadora, sigue en una columna angosta y con la barra abajo.
- **RN-8:** se cumple la constitution §7: 360 px primero, sin scroll horizontal desde 320 px, 44×44 px para tocar, y Lighthouse mobile de 90 o más en Performance y Accessibility para el catálogo. Si el celular pide menos movimiento, las hojas aparecen sin animación.

## Fuera de alcance
- **008, portada editable desde el panel:** la dueña sube la foto, escribe el título y elige a qué categoría lleva. Es la próxima feature.
- Subir una foto propia para cada categoría.
- "Ver el catálogo" desde el panel, y un menú de cuenta.
- Editar la cinta de avisos desde el panel.
- Cambiar los colores, un logo definitivo o un modo oscuro.
- Un diseño del panel para computadora.
- Fotos por color, favoritos, carrito y pagos.

## Riesgos y temas para el plan
- **Falta la foto de la portada.** La del lienzo salió de Instagram, y esas fotos no van al repo, que es público. Hace falta una foto vertical que la dueña confirme que puede usar. Mientras tanto va una provisoria: el usuario decidió el 2026-12-23 cargar la definitiva después.
- **Las miniaturas quedan chicas (CA-5).** Hoy miden hasta 400 px de lado: una prenda vertical tiene unos 300 px de ancho, y en la grilla de un celular actual hacen falta entre 390 y 585. El plan define un tamaño intermedio y qué se hace con las fotos ya subidas.
- **Quién implementa:** esta feature la implementa Claude Code, por pedido del usuario. Lee el diseño directo del lienzo.
- **Teclado en iPhone (CA-15):** al cambiar de pantalla, iOS puede dejar el buscador enfocado sin abrir el teclado. Se prueba en un celular de verdad.
- **Dependencia nueva:** Gloock (`@fontsource/gloock`), solo para el logo. Se justifica en `MEMORY.md`.
- **Tests que se van a romper:** los que buscan textos o el orden de las pantallas del panel, y los del pie del catálogo.
- **Tamaño:** toca todas las pantallas. El plan la divide en etapas que dejen la app funcionando al final de cada una.

## Preguntas resueltas (2026-12-22)
- [x] La portada es fija por ahora; que se edite desde el panel pasa a la 008 (RN-1).
- [x] Las fotos de las categorías son automáticas (RN-2 y RN-3).
- [x] El inicio del panel arranca por "Hoy" (CA-37).
- [x] "Salir" es un ícono en el encabezado, con confirmación (CA-34).
- [x] El encabezado del panel es blanco, con una línea abajo (CA-32).
- [x] El total es el título del detalle de una venta (CA-49).

## Propuestas confirmadas al aprobar la spec (2026-12-22)
- [x] El inicio en `/` y el catálogo en `/prendas` (CA-18, CA-20).
- [x] "Catálogo" en la barra, en lugar de "Categorías", y "Buscar" abre el catálogo con el buscador enfocado (CA-14, CA-15).
- [x] En la prenda, el botón de WhatsApp reemplaza a la barra (CA-25).
- [x] Solo se marca la prenda inactiva (CA-43), y las ventas se agrupan por día (CA-48).
- [x] La versión de computadora se ve desde los 1024 px (CA-29).
- [x] El encabezado del catálogo queda como en el lienzo, sin la línea que se sumó en el panel.

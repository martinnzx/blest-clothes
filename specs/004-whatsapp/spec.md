# Spec 004: Botón de WhatsApp con mensaje prearmado

**Estado:** ✅ aprobada (2026-12-21)

## Objetivo
Que una clienta que encontró una prenda en el catálogo pueda consultarla o pedirla por WhatsApp con un toque, sin tener que escribir de qué prenda habla. El mensaje llega a la dueña con el nombre, el precio, el talle y el color elegidos y el link de la prenda, así no tiene que repreguntar. Con la 004 terminada, la app se puede usar con clientas reales: la compra se cierra por WhatsApp, sin pagos online ni carrito.

## Actores
- **Visitante:** cualquier persona, sin login. Es quien toca el botón.
- **Dueña:** recibe los mensajes en su WhatsApp. No gana pantallas nuevas: el número se configura en el frontend (RN-1).

## Qué se usa (sobre la 003)
No hay entidades nuevas ni cambios en el backend. El botón usa lo que el detalle ya tiene:

| Dato | De dónde sale |
|---|---|
| Nombre, precio y si está sin stock | la prenda que devuelve `/api/public/prendas/{id}` |
| Talle y color elegidos | la selección de la clienta en el detalle (HU-003.5) |
| Link de la prenda | la URL pública del detalle (`/prendas/:id`, CA-23 de la 003) |
| Número de WhatsApp | la configuración del frontend (RN-1) |

## Historias de usuario

### HU-004.1: Consultar una prenda por WhatsApp
**Como** visitante **quiero** consultar una prenda por WhatsApp con un toque **para** pedirla sin tener que explicar cuál es.

- **CA-1:** **Dado** el detalle de una prenda con stock, **cuando** lo miro, **entonces** abajo, en el lugar reservado en la 003 (CA-16), veo el botón "Consultar por WhatsApp", de ancho completo en el celular.
- **CA-2:** **Dado** que toco el botón, **cuando** se abre el link, **entonces** se abre WhatsApp (la app en el celular, WhatsApp Web en la compu) con un chat al número de Blest y el mensaje ya escrito, listo para enviar. La pestaña del catálogo no se pierde.
- **CA-3:** **Dado** que elegí talle y color, **cuando** toco el botón, **entonces** el mensaje lleva el nombre, el precio, el talle, el color y el link de la prenda. Por ejemplo:
  ```
  ¡Hola! Me interesa esta prenda:
  *Top Morley* - $12.500
  Talle: M · Color: Negro
  https://<dominio>/prendas/12
  ```
- **CA-4:** **Dado** que no elegí talle ni color, **cuando** toco el botón, **entonces** el mensaje lleva el nombre, el precio y el link, y pregunta "¿Qué talles y colores tienen?". Si elegí solo uno de los dos, el mensaje lleva el que elegí y pregunta por el otro (por ejemplo, "Talle: M" y "¿En qué colores la tienen?"). El botón funciona siempre: no obliga a elegir.
- **CA-5:** **Dado** que cambio el talle o el color después de verlo, **cuando** toco el botón, **entonces** el mensaje lleva la última elección, no la anterior.
- **CA-6:** **Dado** una prenda sin variantes cargadas, **cuando** abro su detalle, **entonces** se comporta como una prenda sin stock (CA-7 y CA-8), porque el backend ya la marca así (`sinStock`, RN-3 de la 003).

### HU-004.2: Consultar una prenda sin stock
**Como** visitante **quiero** poder preguntar por una prenda sin stock **para** saber si va a volver a entrar.

- **CA-7:** **Dado** una prenda sin stock en ninguna variante (CA-21 de la 003), **cuando** abro su detalle, **entonces** el botón se muestra igual, pero dice "Consultar si vuelve a entrar".
- **CA-8:** **Dado** ese botón, **cuando** lo toco, **entonces** el mensaje lleva el nombre y el link, y pregunta si va a volver a entrar. No lleva talle ni color (todos están tachados y no se pueden elegir). Por ejemplo:
  ```
  ¡Hola! Vi esta prenda sin stock:
  *Top Morley*
  ¿Va a volver a entrar?
  https://<dominio>/prendas/12
  ```

### HU-004.3: Escribir a Blest sin una prenda en particular
**Como** visitante **quiero** escribirle a Blest desde el catálogo **para** hacer una consulta general (envíos, talles, formas de pago).

- **CA-9:** **Dado** cualquier pantalla pública (la grilla o el detalle), **cuando** la miro, **entonces** veo un link "Escribinos por WhatsApp" en el marco de las pantallas públicas (encabezado o pie). No es un botón flotante: no tapa la grilla ni el botón "Ver más" en el celular.
- **CA-10:** **Dado** ese link, **cuando** lo toco, **entonces** se abre WhatsApp con el mensaje "¡Hola! Tengo una consulta." listo para enviar.
- **CA-11:** **Dado** el panel admin, **cuando** lo uso, **entonces** no aparece ni el link general ni ningún botón de WhatsApp.

### HU-004.4: Accesible y cómodo en el celular
- **CA-12:** El botón y el link miden 44×44 px como mínimo, se pueden usar con el teclado y su texto dice qué hacen. Como abren otra aplicación o pestaña, se le avisa a los lectores de pantalla (por ejemplo, "(se abre WhatsApp)" en texto solo para lectores).
- **CA-13:** En el celular (360 px), el botón del detalle queda al alcance del pulgar y no genera scroll horizontal.

## Reglas de negocio
- **RN-1:** el número de WhatsApp de Blest se configura en **un solo lugar** del frontend (un archivo de configuración), en formato internacional y solo con dígitos, como lo pide `wa.me` (por ejemplo, `5491112345678` para Argentina). No es un secreto: va a estar a la vista en cada link. Cambiarlo requiere volver a compilar y desplegar el frontend.
- **RN-2:** los links usan `https://wa.me/<número>?text=<mensaje>`, con el mensaje codificado para URL (los saltos de línea, tildes, `$` y `*` tienen que llegar bien).
- **RN-3:** el link de la prenda dentro del mensaje es la URL **completa** del detalle (con el dominio), para que la dueña la pueda tocar desde su WhatsApp.
- **RN-4:** el precio del mensaje usa el mismo formato que el detalle (`formatearPrecio`), así lo que la clienta ve y lo que llega coinciden.
- **RN-5:** el nombre de la prenda va entre asteriscos (`*Top Morley*`), que WhatsApp muestra en negrita.
- **RN-6:** armar el mensaje es lógica pura (entra la prenda y la elección, sale el texto), separada del componente y con sus propios tests.
- **RN-7:** el diseño sigue la constitution §7 y la identidad "Bordó satinado": el botón es `appBoton` con la variante `principal` (no el verde de WhatsApp), y el link general usa una variante discreta.

## Fuera de alcance
- Editar el número de WhatsApp desde el panel admin (si algún día hace falta, va al backlog).
- Un botón flotante de WhatsApp.
- Registrar o contar las consultas que se hacen (métricas): la venta se registra a mano en la 005.
- Varias dueñas o varios números (por ejemplo, uno por sucursal).
- Meta tags para que el link de la prenda muestre una vista previa con foto en WhatsApp (sigue en el backlog de SEO de la 003).
- Cambios en el backend.

## Preguntas resueltas (2026-12-21)
- [x] El número se configura en el frontend, en un archivo de configuración (RN-1). No va en el backend ni en el panel.
- [x] El mensaje siempre lleva nombre, precio y link; suma talle y color si se eligieron, y si no, pregunta por ellos. El botón nunca obliga a elegir (CA-3, CA-4).
- [x] Sin stock, el botón se muestra igual pero dice "Consultar si vuelve a entrar", y el mensaje lo pregunta (CA-7, CA-8). En el detalle, una combinación sin stock no se puede elegir (CA-18 de la 003), así que el único caso sin stock es la prenda entera.
- [x] Hay un link general "Escribinos por WhatsApp" en el marco de las pantallas públicas, en el encabezado o el pie, no flotante (CA-9).
- [x] **El número de Blest es +54 9 3885 25-5830**, que en el formato de `wa.me` queda `5493885255830` (RN-1). Con él se hace la prueba en un celular de verdad.
- [x] Los textos de los mensajes (CA-3, CA-4, CA-8 y CA-10) quedan como están. La dueña los puede ajustar más adelante: viven en un solo archivo (ver `plan.md`).

# Plan 004: Botón de WhatsApp con mensaje prearmado

**Estado:** ✅ aprobado (2026-12-21) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/004-whatsapp`

## Resumen en criollo
Es una feature **solo de frontend**. En el detalle de una prenda, el lugar reservado en la 003 pasa a tener un botón que es un link a `https://wa.me/5493885255830?text=<mensaje>`. El mensaje se arma con lo que el detalle ya sabe: la prenda, el talle y el color elegidos, y la URL de la página. Además, el layout público suma un pie con el link "Escribinos por WhatsApp".

Todo lo de WhatsApp (el número, los textos y cómo se arma el link) vive en **un solo archivo de funciones puras**, que se prueba sin pantallas. Los componentes solo lo llaman.

```
features/catalogo/whatsapp.ts        ← el número, los textos y el armado del link (puro, con tests)
        │
        ├── detalle/  → <a appBoton [href]="linkWhatsApp()">Consultar por WhatsApp</a>
        │                 (computed: prenda + talle + color + URL → link)
        └── layout/   → <footer><a appBoton variante="texto" [href]="...">Escribinos por WhatsApp</a></footer>
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| Dónde va el número | Una constante `NUMERO_WHATSAPP = '5493885255830'` en `features/catalogo/whatsapp.ts`, junto con los textos | RN-1: un solo lugar. Solo lo usa el catálogo, así que vive en la feature. No hace falta `environment.ts`: el número es el mismo en desarrollo y en producción, y Angular ya no los genera por defecto. |
| Armado del mensaje | Funciones puras: `mensajePrenda(datos)`, `MENSAJE_GENERAL` y `linkWhatsApp(mensaje)`. `mensajePrenda` recibe `{ nombre, precio, url, sinStock, talle, color }` (talle y color son el **nombre** o `null`) | RN-6: se prueban todos los casos del mensaje sin montar el componente, igual que `variantes.ts` en la 003. Recibir nombres y no ids hace que la función no dependa de las variantes. |
| Codificar el texto | `encodeURIComponent(mensaje)` en `linkWhatsApp` | RN-2: los saltos de línea pasan a `%0A`, el espacio a `%20`, y las tildes, `$` y `·` también se codifican. Es la función estándar del navegador: no suma dependencias. |
| URL de la prenda | El componente arma `${document.location.origin}/prendas/${id}` con `inject(DOCUMENT)` y se la pasa a `mensajePrenda` | RN-3: tiene que ser completa para que la dueña la toque en WhatsApp. Con `DOCUMENT` inyectado (y no `window` directo) se puede probar. En desarrollo va a decir `localhost`, y es lo esperado. |
| El botón del detalle | `<a appBoton ancho="completo" [href]="linkWhatsApp()" target="_blank" rel="noopener noreferrer">`, dentro del `<div data-lugar="whatsapp">`, que se queda | Es un link de verdad (RN-7, `appBoton` ya admite `<a>`). `target="_blank"` cumple el "no se pierde la pestaña" de CA-2. `rel="noopener noreferrer"` evita que la página abierta controle a la nuestra. El `data-lugar` se queda porque el test de la 003 lo busca. |
| El link se recalcula solo | `linkWhatsApp` es un `computed` que lee `prenda()`, `talleElegido()` y `colorElegido()` | CA-5: al cambiar la elección, el link cambia sin código extra. `colorElegido` ya existe; se suma `talleElegido` igual. |
| El texto del botón | "Consultar por WhatsApp" o, si `prenda.sinStock`, "Consultar si vuelve a entrar". Los dos con `<span class="sr-only"> (se abre WhatsApp)</span>` | CA-7 y CA-12. El `sr-only` de Tailwind deja el texto solo para los lectores de pantalla. |
| Dónde va el link general | Un `<footer>` en `features/catalogo/layout/layout.ts`, debajo del `<router-outlet>`, con `appBoton variante="texto"` | El encabezado (`app.html`) lo comparten el catálogo y el admin: ponerlo ahí obligaría a esconderlo en el admin según la ruta. El layout público ya es solo de la grilla y el detalle, así que CA-11 se cumple sin ninguna condición. |
| Ícono | Ninguno por ahora: solo texto | El logo de WhatsApp es una marca registrada y sumarlo no aporta a los CA. Si la dueña lo pide, va al backlog. |
| Backend | Sin cambios | Ya da todo lo que hace falta (`/api/public/prendas/{id}` con `sinStock`). |
| Dependencias nuevas | **Ninguna** | — |

## Los mensajes (en `whatsapp.ts`)
El nombre va entre asteriscos (RN-5) y el precio con `formatearPrecio` (RN-4), que da `$ 18.000`.

| Caso | Mensaje |
|---|---|
| Con stock, talle y color (CA-3) | `¡Hola! Me interesa esta prenda:` / `*Top morley* - $ 18.000` / `Talle: M · Color: Negro` / `<url>` |
| Con stock, sin elegir nada (CA-4) | `¡Hola! Me interesa esta prenda:` / `*Top morley* - $ 18.000` / `¿Qué talles y colores tienen?` / `<url>` |
| Con stock, solo el talle (CA-4) | … / `Talle: M` / `¿En qué colores la tienen?` / `<url>` |
| Con stock, solo el color (CA-4) | … / `Color: Negro` / `¿En qué talles la tienen?` / `<url>` |
| Sin stock o sin variantes (CA-6 a CA-8) | `¡Hola! Vi esta prenda sin stock:` / `*Top morley*` / `¿Va a volver a entrar?` / `<url>` |
| General (CA-10) | `¡Hola! Tengo una consulta.` |

(`/` marca un salto de línea, `\n`.) Si sin stock llegara un talle o color, se ignora.

## Frontend
| Pieza | Qué hace |
|---|---|
| `features/catalogo/whatsapp.ts` | **Nuevo.** `NUMERO_WHATSAPP`, `MENSAJE_GENERAL`, `mensajePrenda(datos)` y `linkWhatsApp(mensaje)`. Solo funciones y constantes, sin Angular. |
| `features/catalogo/whatsapp.spec.ts` | **Nuevo.** Los 6 casos de la tabla, la codificación y el formato del número. |
| `features/catalogo/detalle/detalle.ts` | `inject(DOCUMENT)`, el `computed` `talleElegido` y el `computed` `linkWhatsApp`. |
| `features/catalogo/detalle/detalle.html` | El `<a appBoton>` adentro del `<div data-lugar="whatsapp">`, con su texto según `sinStock`. El comentario del CA-16 se actualiza. |
| `features/catalogo/detalle/detalle.spec.ts` | Tests del botón (ver abajo). |
| `features/catalogo/layout/layout.ts` | El `<footer>` con el link general. Importa `Boton`. |
| `features/catalogo/layout/layout.spec.ts` | **Nuevo.** El link general está y apunta al mensaje general. |
| `features/admin/layout/layout.spec.ts` | Un test más: el panel no tiene ningún link a `wa.me` (CA-11). |

## Tests
**Frontend** (`npm test`)
- `whatsapp.spec.ts`:
  - los 6 mensajes de la tabla, comparando el texto completo;
  - `linkWhatsApp` empieza con `https://wa.me/5493885255830?text=`, y al decodificar el `text` (`decodeURIComponent`) vuelve el mensaje igual, con saltos de línea, tildes, `$`, `*` y `·`;
  - `NUMERO_WHATSAPP` tiene solo dígitos (`/^\d+$/`).
- `detalle.spec.ts`:
  - con stock: el botón dice "Consultar por WhatsApp", tiene `target="_blank"` y `rel="noopener noreferrer"`, y su `href` lleva el nombre, el precio y la URL completa de la prenda;
  - al elegir talle y color, el `href` cambia y los lleva (CA-5);
  - sin stock: dice "Consultar si vuelve a entrar" y el mensaje pregunta si vuelve (CA-7, CA-8);
  - sigue estando el `[data-lugar="whatsapp"]`.
- `catalogo/layout/layout.spec.ts`: el link "Escribinos por WhatsApp" con el mensaje general y `target="_blank"`.
- `admin/layout/layout.spec.ts`: no hay ningún `a[href*="wa.me"]`.

**Backend:** sin cambios. `./mvnw verify` no hace falta salvo para el CI.

**Manual (DoD):**
- a 360 px con DevTools: el botón de ancho completo, el pie, sin scroll horizontal, y el foco visible con Tab;
- **en un celular de verdad** (CA-2): `npm start -- --host 0.0.0.0` y entrar desde el celular a `http://<IP de la PC>:4200` en la misma red Wi-Fi. Tocar el botón tiene que abrir la app de WhatsApp con el chat de Blest y el mensaje escrito, y volver al navegador tiene que mostrar el catálogo. Probar también un caso sin stock y el link general. (El proxy de `npm start` ya manda `/api` al backend de la PC.) En la compu, el mismo link abre WhatsApp Web.

## Conceptos nuevos que no cubren los apuntes anteriores
Antigravity los explica en el chat antes de cada tarea, preguntando primero cuáles no conoce.
1. **Links de WhatsApp (`wa.me`)** y el formato internacional del número.
2. **`encodeURIComponent`**: por qué un texto no puede ir tal cual en una URL.
3. **`target="_blank"` y `rel="noopener noreferrer"`**: qué riesgo evitan.
4. **Inyectar `DOCUMENT`** en vez de usar `window` o `document` directo.
5. **Probar en un celular desde la red local** (`--host 0.0.0.0`).

## CA → dónde se cumple
| CA | Dónde | Test |
|---|---|---|
| 1 botón en el lugar reservado | `detalle.html` | componente, manual |
| 2 abre WhatsApp sin perder la pestaña | `linkWhatsApp`, `target="_blank"` | componente (atributos), manual en el celular |
| 3-4 mensaje según la elección | `mensajePrenda` | unitario |
| 5 la última elección | `computed` `linkWhatsApp` | componente |
| 6-8 sin stock y sin variantes | `mensajePrenda`, `detalle.html` | unitario, componente |
| 9-10 link general | `catalogo/layout/layout.ts`, `MENSAJE_GENERAL` | componente, manual |
| 11 nada en el admin | el link vive en el layout público | componente (layout del admin) |
| 12 44 px, teclado y lectores | `appBoton`, `sr-only` | manual |
| 13 360 px y pulgar | `ancho="completo"` | manual |
| RN-1 un solo lugar | `NUMERO_WHATSAPP` | unitario (formato) |
| RN-2 codificación | `linkWhatsApp` | unitario |
| RN-3 URL completa | `DOCUMENT.location.origin` | componente |

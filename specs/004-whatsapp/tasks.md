# Tasks 004: Botón de WhatsApp con mensaje prearmado

**Estado:** ✅ terminada (2026-12-21) · **Spec:** [`spec.md`](spec.md) · **Plan:** [`plan.md`](plan.md) · **Rama:** `feature/004-whatsapp`

Las implementa **Antigravity**, de a una, con el ciclo de `AGENTS.md` ("Si sos el implementador"):
1. preguntarle al usuario qué conceptos de la tarea no conoce, y explicarlos en el chat cuando dé el sí;
2. implementar solo esa tarea;
3. correr los tests;
4. tildarla y anotar el resultado debajo;
5. registrar en `MEMORY.md` las decisiones nuevas;
6. esperar la revisión del usuario.

Commits solo cuando el usuario los pida. Antes de tocar el frontend, leer `frontend/AGENTS.md`.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

**Todas las tareas son de `frontend/`.** Las rutas de abajo son relativas a `frontend/src/app/`. El backend no cambia.

---

- [x] **T01: El armado de los mensajes y del link.** 💡 🧪
  - **Archivos:** crea `features/catalogo/whatsapp.ts` y `features/catalogo/whatsapp.spec.ts`.
  - **Qué hacer** (plan: "Decisiones técnicas" y "Los mensajes"):
    - `export const NUMERO_WHATSAPP = '5493885255830';`, con un comentario que diga que es el número de Blest (+54 9 3885 25-5830) en el formato de `wa.me`: solo dígitos, con el código de país y el 9 (RN-1).
    - `export const MENSAJE_GENERAL = '¡Hola! Tengo una consulta.';` (CA-10).
    - `export interface DatosMensaje { nombre: string; precio: number; url: string; sinStock: boolean; talle: string | null; color: string | null; }`.
    - `export function mensajePrenda(datos: DatosMensaje): string`, que devuelve exactamente los textos de la tabla "Los mensajes" del plan, con `\n` entre líneas:
      - el nombre va entre asteriscos (RN-5) y el precio con `formatearPrecio` de `shared/precio.ts` (RN-4);
      - con stock, lleva talle y color si están; si falta uno, pregunta por él; si faltan los dos, pregunta "¿Qué talles y colores tienen?" (CA-3, CA-4);
      - sin stock, lleva el texto de "sin stock", sin precio, y talle y color se ignoran (CA-8);
      - la URL siempre va en la última línea.
    - `export function linkWhatsApp(mensaje: string): string`, que devuelve `` `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}` `` (RN-2).
    - Ningún import de Angular: son funciones puras (RN-6), como `features/catalogo/detalle/variantes.ts`.
  - **Cómo se prueba:** en `whatsapp.spec.ts`:
    - los 6 casos de la tabla del plan, comparando el texto completo con `toBe`: talle y color, nada elegido, solo talle, solo color, sin stock (con talle y color de más, que se ignoran) y general;
    - `linkWhatsApp`: empieza con `https://wa.me/5493885255830?text=`, no tiene espacios ni saltos de línea sin codificar, y `decodeURIComponent` del texto devuelve el mensaje original con tildes, `$`, `*` y `·`;
    - `NUMERO_WHATSAPP` cumple `/^\d+$/`.

    Correr con `cd frontend && npm test`.
  - **Terminada cuando:** los tests nuevos y los 165 anteriores pasan.
  - **Resultado (2026-12-21):** creados `whatsapp.ts` y `whatsapp.spec.ts` sin cambios respecto al plan (y verificados con Prettier). `npm test` en verde: 29 archivos, 173 tests (8 nuevos + 165 anteriores).

- [x] **T02: El botón en el detalle de la prenda.** 💡 🧪 📱
  - **Archivos:** toca `features/catalogo/detalle/detalle.ts`, `detalle.html` y `detalle.spec.ts`.
  - **Qué hacer** (plan: "El botón del detalle", "El link se recalcula solo" y "URL de la prenda"):
    - en `detalle.ts`:
      - `private readonly document = inject(DOCUMENT);`;
      - un `computed` `talleElegido`, igual que el `colorElegido` que ya existe pero con `talles()` y `talleId()`;
      - un `computed` `linkWhatsApp` que, si hay `prenda()`, devuelve `linkWhatsApp(mensajePrenda({ nombre, precio, sinStock, url: `${this.document.location.origin}/prendas/${prenda.id}`, talle: this.talleElegido(), color: this.colorElegido() }))`. Como la función importada se llama igual, importarla con otro nombre o ponerle otro nombre al `computed` (por ejemplo, `enlaceWhatsApp`).
    - en `detalle.html`, dentro del `<div class="min-h-11" data-lugar="whatsapp">` (se queda, el test de la 003 lo busca):
      ```html
      <a appBoton ancho="completo" [href]="enlaceWhatsApp()" target="_blank" rel="noopener noreferrer">
        {{ prenda.sinStock ? 'Consultar si vuelve a entrar' : 'Consultar por WhatsApp' }}
        <span class="sr-only">(se abre WhatsApp)</span>
      </a>
      ```
      Actualizar el comentario del CA-16 para que diga que es el botón de la 004. No se le agregan clases de color al `appBoton`: va con la variante `principal`, que es la de por defecto (RN-7 y la regla de `frontend/AGENTS.md`).
  - **Cómo se prueba:** en `detalle.spec.ts`, con los helpers `prendaCatalogo` y `variante` de `src/testing/prenda-catalogo-de-prueba.ts`:
    - con stock: el link dice "Consultar por WhatsApp", tiene `target="_blank"` y `rel="noopener noreferrer"`, y al decodificar su `href` contiene `*Top morley*`, `$ 18.000` y `/prendas/7` con el origen completo (`http://...`);
    - al elegir un talle y un color (clic en el chip y en el círculo), el `href` cambia y lleva `Talle: … · Color: …` (CA-5);
    - con `sinStock: true`: dice "Consultar si vuelve a entrar" y el mensaje lleva "¿Va a volver a entrar?" (CA-7, CA-8);
    - sigue existiendo `[data-lugar="whatsapp"]`.

    Correr con `cd frontend && npm test`. 📱 Con `npm start`, a 360 px en DevTools: el botón ocupa todo el ancho, no hay scroll horizontal y con Tab el foco se ve.
  - **Terminada cuando:** los tests pasan y la prueba a 360 px está anotada abajo.
  - **Resultado (2026-12-21):** implementados `talleElegido`, `enlaceWhatsApp` (con `inject(DOCUMENT)` de `@angular/core`) en `detalle.ts` y el `<a appBoton ancho="completo">` dentro de `[data-lugar="whatsapp"]` en `detalle.html`, con 3 tests nuevos en `detalle.spec.ts` (y Prettier verificado). `npm test` en verde: 29 archivos, 176 tests (3 nuevos + 173 anteriores). Prueba manual a 360 px en DevTools confirmada por el usuario: ancho completo, sin scroll horizontal y foco visible con Tab.

- [x] **T03: El link general en el pie del catálogo.** 🧪 📱
  - **Archivos:** toca `features/catalogo/layout/layout.ts` y `features/admin/layout/layout.spec.ts`; crea `features/catalogo/layout/layout.spec.ts`.
  - **Qué hacer** (plan: "Dónde va el link general"):
    - en el template de `layout.ts`, debajo del `<router-outlet />` y dentro del mismo `div`, un `<footer>` con borde arriba (`border-t border-borde`), un poco de margen y el contenido centrado, con:
      ```html
      <a appBoton variante="texto" [href]="enlaceGeneral" target="_blank" rel="noopener noreferrer">
        Escribinos por WhatsApp<span class="sr-only"> (se abre WhatsApp)</span>
      </a>
      ```
      donde `protected readonly enlaceGeneral = linkWhatsApp(MENSAJE_GENERAL);`. Importar `Boton`.
    - Actualizar el comentario de la clase: el layout ahora también tiene el pie con el link general (CA-9).
  - **Cómo se prueba:**
    - en `catalogo/layout/layout.spec.ts` (nuevo, puede seguir el estilo de `admin/layout/layout.spec.ts`): el link "Escribinos por WhatsApp" existe, su `href` es `linkWhatsApp(MENSAJE_GENERAL)` y tiene `target="_blank"` (CA-9, CA-10);
    - en `admin/layout/layout.spec.ts`, un test más: no hay ningún `a[href*="wa.me"]` en el panel (CA-11).

    Correr con `cd frontend && npm test`. 📱 A 360 px: el pie se ve en la grilla (después de "Ver más") y en el detalle, sin scroll horizontal y sin tapar nada.
  - **Terminada cuando:** los tests pasan y la prueba a 360 px está anotada abajo.
  - **Resultado (2026-12-21):** agregado el `<footer>` con el link "Escribinos por WhatsApp" en `features/catalogo/layout/layout.ts`, creado `features/catalogo/layout/layout.spec.ts` (1 test) y sumado el test de ausencia en el admin en `features/admin/layout/layout.spec.ts` (Prettier verificado). `npm test` en verde: 30 archivos, 178 tests (2 nuevos + 176 anteriores). Prueba manual a 360 px confirmada por el usuario: el pie se ve bien en la grilla y en el detalle, sin scroll horizontal ni tapar contenido.

- [x] **T04: Prueba manual en un celular de verdad y cierre de la implementación.** 💡 📱
  - **Archivos:** solo `tasks.md`, para anotar el resultado (y `MEMORY.md` si sale alguna decisión).
  - **Qué hacer:**
    - levantar el entorno (Docker, backend y frontend), con el frontend abierto a la red: `cd frontend && npm start -- --host 0.0.0.0`;
    - desde el celular, en la misma red Wi-Fi, entrar a `http://<IP de la PC>:4200`. La IP sale de `ipconfig` (IPv4 de la placa Wi-Fi o Ethernet). Si no carga, puede ser el firewall de Windows, que pregunta la primera vez por Node.
  - **Cómo se prueba** (es el CA-2 y no se puede automatizar):
    - [x] en una prenda con stock, sin elegir nada: se abre la app de WhatsApp, con el chat de Blest y el mensaje que pregunta por talles y colores;
    - [x] eligiendo talle y color: el mensaje los lleva;
    - [x] en una prenda sin stock: el botón dice "Consultar si vuelve a entrar" y el mensaje lo pregunta;
    - [x] el link "Escribinos por WhatsApp" del pie abre el mensaje general;
    - [x] al volver al navegador, el catálogo sigue en la misma prenda;
    - [x] en la compu, el botón abre WhatsApp Web;
    - [x] el link que llega en el mensaje se puede tocar (en desarrollo apunta a la IP de la PC, y es lo esperado).

    No hace falta enviar los mensajes: alcanza con ver que llegan escritos.
  - **Terminada cuando:** todos los puntos están tildados, `npm test` pasa completo y el resultado queda anotado abajo. Con eso, la implementación vuelve a Claude Code para el `/code-review` y el cierre de la documentación (no es una tarea de Antigravity).
  - **Resultado (2026-12-21):** el usuario probó todos los puntos en un celular real desde la red local (`npm start -- --host 0.0.0.0`) y en la compu: todo funcionó como corresponde, sin hallazgos ni cambios pendientes. `npm test` en verde (30 archivos, 178 tests) y `npm run build` sin errores. Listo para `/code-review` y cierre en Claude Code.

---

## Cierre (Claude Code, 2026-12-21)
- **`/code-review`** de la feature completa (`develop...feature/004-whatsapp`): sin hallazgos importantes. No hubo nada que corregir.
- **Documentación:** `tasks.md`, `specs/roadmap.md`, `MEMORY.md` y la memoria de Claude Code, al día. La constitution y los `AGENTS.md` no cambian: no hubo reglas ni comandos nuevos.
- **PR #15** a `develop`.

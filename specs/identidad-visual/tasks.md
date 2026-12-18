# Tasks: Identidad visual

**Estado:** ✅ terminada (mergeada en `develop` el 2026-12-18, PR #10) · aprobada el 2026-12-17 · **Plan:** [`plan.md`](plan.md)

Se hace **una tarea por vez**:
1. se le pregunta al usuario qué conceptos nuevos de la tarea no conoce, y se explican en el chat cuando él da el sí;
2. se implementa y el usuario la revisa;
3. se corren `npm test` y `npm run build`, y se tilda;
4. se hace el commit solo cuando el usuario lo pide.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

## Base

- [x] **T01: Fuentes y tokens.** 💡 Hecho: `@fontsource-variable/jost` y `@fontsource-variable/bodoni-moda` 5.3.1 (Bodoni con el eje óptico, `opsz.css`; la cursiva queda para la 003, que es la que la usa). El CSS inicial pasó de 18,07 KB a 18,93 KB (comprimido, de 3,83 KB a 4,37 KB): solo crecieron los `@font-face`, porque las fuentes son archivos aparte con hash (Jost 26 KB y Bodoni 46 KB, solo el subset latino). El JS no cambió.
  - Instalar `@fontsource-variable/bodoni-moda` y `@fontsource-variable/jost`, e importarlas en `styles.css`.
  - En el `@theme`:
    - borrar la paleta de Tailwind con `--color-*: initial`;
    - cargar los tokens de color del plan;
    - definir `--font-sans` y `--font-serif`;
    - anotar el contraste en un comentario.
  - En `@layer base`: el `body` con `fondo` y `tinta`, y el foco con `:focus-visible`.
  - En `index.html`, el `theme-color` pasa a `#6B1530`.
  - Anotar las dependencias en `MEMORY.md`.
  - Al terminar, las pantallas actuales se van a ver sin colores, porque sus clases dejan de existir. Es esperable y se arregla en T06 a T08: se trabaja en la rama, y nada de esto se mergea por la mitad.
  - 🧪 El build compila y el peso del bundle inicial se anota antes y después.
- [x] **T02: Logo y favicon.** Hecho: el logo va en el header general de la app (`app.html`), que se ve en el login y en el panel; el lector de pantalla lee "Blest Clothes". El `favicon.ico` de Angular queda solo como respaldo para navegadores sin SVG (reemplazarlo cuando haya logo definitivo).
  - `<app-logo>` (`chico` o `grande`, con `aria-label`).
  - `public/favicon.svg`: la "B" como trazo, sobre bordó.
  - El `<link rel="icon">` en `index.html`.
  - 🧪 El componente muestra "BLEST" y tiene su `aria-label`.

## Componentes base (`shared/ui/`)

- [x] **T03: Botón.** 💡 Hecho como `@Directive` (no necesita plantilla: solo pone clases). Comprobado que Tailwind genera las clases escritas en el `.ts`.
  - `button[appBoton]` y `a[appBoton]`, con `variante` (`principal`, `secundario`, `peligro` o `texto`) y `ancho` (`normal` o `completo`), que pone las clases desde `host`.
  - 🧪 Cada variante pone sus clases, y un botón deshabilitado no dispara el click.
- [x] **T04: Entrada y Campo.** 💡 Hecho. `Campo` suma `opcional` (el "(opcional)" que ya usaba la descripción). Comprobado que Tailwind genera la variante `aria-invalid:` como `[aria-invalid=true]`.
  - `input[appEntrada]`, `select[appEntrada]` y `textarea[appEntrada]`, con el borde de error cuando tienen `aria-invalid="true"`.
  - `<app-campo>`, con `etiqueta`, `para`, `error` y `ayuda`.
  - 🧪 El label queda asociado por `for` y el error aparece con `id="{para}-error"`, solo cuando hay error.
- [x] **T05: Chip y aviso.** Hecho. El chip mide 44 px (el plan decía 40 más separación; se prefirió cumplir los 44 de la constitution sin depender del espacio).
  - `button[appChip]`, con `seleccionado` y `aria-pressed`.
  - El aviso (`aviso.ts`) pasa a los tokens.
  - 🧪 El chip cambia `aria-pressed` y su estilo de seleccionado. Los tests del aviso siguen en verde.

## Aplicar al panel

- [x] **T06: Login, layout e inicio.** 📱 Hecho. Cambio respecto del plan: el login no repite el logo grande, porque el header de la app ya muestra el logo arriba de todo (el tamaño `grande` queda para la portada del catálogo). Los tipos locales `Campo` de login y edición pasaron a `NombreCampo`, para no chocar con el componente.
  - El logo grande en el login y el chico en la cabecera del layout.
  - La barra de abajo con los tokens.
  - El aviso de "sesión expirada" con los colores de alerta.
  - Los títulos en `font-serif`.
  - Todo usando `Campo`, `Entrada` y `Boton`.
  - 🧪 Los specs existentes siguen en verde.
  - `grep` de clases viejas en estas pantallas: tiene que dar cero.
- [x] **T07: Listas.** 📱 Hecho. Hallazgo: sumarle a un botón base clases que compiten con las suyas (`px-0`, `text-lg`, `min-h-14`) no es confiable, porque gana la que Tailwind generó después. Se agregó la variante `icono` (las flechas ↑↓), se sacó el `min-h-14` del inicio y quedó la regla en `frontend/CLAUDE.md`.
  - `ListaEditable`, que es una sola para las tres listas, con los componentes base.
  - El selector de color nativo se mantiene.
  - 🧪 Los specs existentes siguen en verde.
  - `grep`: cero.
- [x] **T08: Prendas.** 📱 Hecho. El filtro de estado pasó de un desplegable a chips (Todas, Activas, Inactivas), con su test. El "$" del precio va al lado del campo, y los campos de stock van dentro de una caja de 96 px, para no pisar las clases de `appEntrada`. Se sumó la variante `icono-peligro` (la ✕ de las fotos). `grep` en todo `src/app`: cero clases viejas. Al mirar las pantallas en el navegador salieron tres arreglos: el logo, que se veía chico y finito (pasó a 28 px y semibold); la pestaña activa de la barra de abajo, que no tomaba el bordó (mismo conflicto de clases: ahora usa la variante `aria-[current=page]:`); y los filtros del listado, que quedan siempre en una columna. Bundle inicial: JS +0,9 KB y CSS +1,2 KB comprimidos, muy por debajo de lo que pesan las fuentes (CA-11).
  - Listado: el buscador, los chips de filtro y las tarjetas.
  - Edición: los campos, el interruptor Activa, "Borrar" como `peligro` y "Volver" como `texto`.
  - Variantes y fotos.
  - 🧪 Los specs existentes siguen en verde.
  - `grep` en todo `src/app`: cero clases de la paleta vieja (`neutral-`, `red-`, `amber-`, `green-`, `white`, `black`, `marca-[0-9]`).

## Cierre

- [x] **T09: Prueba manual (DoD).** 📱 **Resultado (2026-12-17): parcial.** El usuario probó poco y lo que probó anda. Antes, Claude recorrió en el navegador (ancho de escritorio) el inicio, el listado, la nueva prenda con errores y la lista de colores, y de ahí salieron los ajustes anotados en la T08. Quedan sin probar a fondo: 360 px en todas las pantallas, el foco con Tab y la carga con "Slow 4G"; se anotan como pendiente en el roadmap. A 360 px con DevTools, en todas las pantallas del panel:
  - que no haya scroll horizontal ni textos cortados;
  - que el foco se vea al recorrer con Tab;
  - que los errores se distingan;
  - la red lenta simulada ("Slow 4G"), para ver la fuente de respaldo mientras cargan las fuentes.

  Se anota el resultado acá.
- [x] **T10: Revisión y documentación.** PR #10 mergeado en `develop` el 2026-12-18, con el CI en verde. `/code-review` (2026-12-17): 1 hallazgo, resuelto. El `favicon.ico` de Angular estaba declarado después del SVG, y Chrome se queda con el último ícono que puede usar, así que la pestaña podía mostrar la "A" de Angular. Ahora el SVG va último. Documentación revisada: `MEMORY.md` (decisiones de los componentes base y de las clases), `frontend/CLAUDE.md` (tokens, componentes y regla de clases), roadmap y memoria.
  - `/code-review` y resolver sus hallazgos.
  - Actualizar toda la documentación: `MEMORY.md`, el roadmap, `frontend/CLAUDE.md` (los componentes de `shared/ui/` y los tokens) y la memoria.
  - PR a `develop` con el CI en verde.

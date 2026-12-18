# Plan: Identidad visual

**Estado:** ✅ terminado (PR #10, 2026-12-18) · aprobado el 2026-12-17 · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/identidad-visual`

Solo toca el frontend. El backend no cambia.

## 1. Fuentes
- **Dependencias nuevas:** `@fontsource-variable/bodoni-moda` y `@fontsource-variable/jost`. Van en `dependencies` y se anotan en `MEMORY.md`.
  - Traen los `.woff2` y los `@font-face`, con `font-display: swap` y `unicode-range`.
  - El build de Angular copia los archivos con un hash en el nombre, así el navegador los puede cachear para siempre.
  - No suman nada de JavaScript.
- **Se importan en `styles.css`**, antes del `@theme`:
  ```css
  @import '@fontsource-variable/jost';
  @import '@fontsource-variable/bodoni-moda';
  @import '@fontsource-variable/bodoni-moda/wght-italic.css';
  ```
  El navegador baja solo los subsets que la página usa (el latino), gracias a `unicode-range`.
- **Las versiones variables** traen todos los pesos en un archivo. La de Bodoni Moda trae además el ajuste óptico (el eje `opsz`), que engrosa los trazos finos en tamaños chicos. Ese ajuste es automático (`font-optical-sizing: auto`).

## 2. Tokens en el `@theme` (`src/styles.css`)
- **Primero se borra la paleta de Tailwind:** `--color-*: initial;`. Así `bg-neutral-100`, `text-red-600` o `bg-pink-500` dejan de existir, y solo se pueden usar los colores de Blest. Esto cumple el CA-1 por construcción.
- **Los nombres son por función, no por color.** Si la marca cambia, cambian los valores y los nombres siguen sirviendo (CA-2).

  | Token (`--color-…`) | Valor | Uso |
  |---|---|---|
  | `fondo` | `#FBF7F5` | Fondo de la página |
  | `superficie` | `#FFFFFF` | Inputs, barra de abajo, tarjetas |
  | `tinta` | `#1C1215` | Texto principal |
  | `tinta-suave` | `#4E3C3F` | Texto secundario y ayudas |
  | `tinta-tenue` | `#6E5A5D` | Lo inactivo y los placeholders |
  | `borde` | `#E2D4D3` | Separadores y bordes de tarjetas |
  | `borde-fuerte` | `#9C8286` | Bordes de inputs y chips (3,3:1 sobre el fondo: WCAG pide 3:1 para el borde que marca un control) |
  | `marca` | `#6B1530` | Bordó: acción principal, enlaces, foco |
  | `marca-oscura` | `#521024` | El botón principal apretado |
  | `marca-suave` | `#EBC9CC` | Rosa polvo: fondos suaves y lo seleccionado |
  | `chocolate` | `#4A2C24` | Detalles; queda para el catálogo |
  | `blanco` | `#FFFFFF` | Texto sobre bordó |
  | `error` / `error-suave` | `#A11D2B` / `#FBE9EA` | Errores (texto y fondo) |
  | `exito` / `exito-suave` | `#2E6B3F` / `#E6F2E9` | Avisos de "guardado" |
  | `alerta` / `alerta-suave` | `#7A4A0B` / `#FBF0DC` | "Tu sesión expiró" |

- **Contraste (CA-3):** ya calculado en el borrador. Todos los textos pasan AA: la tinta da 17,2:1, el bordó 11,1:1, el error 7,2:1, el éxito 6:1 y la tinta tenue 6:1 sobre el fondo, y el blanco da 11,8:1 sobre el bordó. El borde de los inputs se oscureció a `#9C8286` para llegar a 3:1.
  - Los valores quedan anotados en un comentario de `styles.css`. Si se cambia un color, se vuelve a calcular.
- **Tipografía:**
  - `--font-sans: 'Jost Variable', ui-sans-serif, system-ui, sans-serif;` es la fuente de todo.
  - `--font-serif: 'Bodoni Moda Variable', Georgia, serif;` es la de la clase `font-serif`.
  - Bodoni solo se usa de 20 px para arriba: el logo, el título de cada pantalla y el precio en el detalle. Por debajo de eso se usa Jost (riesgo anotado en la spec).
- **Foco (CA-8):** una regla base en `@layer base`:
  ```css
  :focus-visible { outline: 2px solid var(--color-marca); outline-offset: 2px; }
  ```
  Así ningún componente tiene que acordarse de marcar el foco.
- **Otros cambios:**
  - El fondo del `body` pasa a ser `fondo`, y el texto, `tinta`.
  - El `theme-color` de `index.html` pasa a `#6B1530`.

## 3. Componentes base (`src/app/shared/ui/`)
**Idea central:** se agregan como **atributos sobre los elementos nativos** (`<button appBoton>`), no como componentes que envuelven el elemento (`<app-boton>`). Así:
- el `<button>` sigue siendo un botón de verdad, con su teclado, `type`, `disabled` y `formControlName`;
- los tests que buscan elementos por rol o por texto siguen funcionando;
- cada pantalla cambia poco: se reemplaza la lista larga de clases por un atributo.

| Pieza | Selector | Entradas | Qué hace |
|---|---|---|---|
| `Boton` | `button[appBoton]`, `a[appBoton]` | `variante`: `principal` (por defecto), `secundario`, `peligro` o `texto`. `ancho`: `normal` o `completo` | Pone las clases: 44 px de alto como mínimo, bordes redondeados, Jost 500, y el estado deshabilitado. Las clases están escritas enteras en el `.ts`, para que Tailwind las encuentre al escanear el código |
| `Entrada` | `input[appEntrada]`, `select[appEntrada]`, `textarea[appEntrada]` | — | Fondo `superficie`, borde `borde-fuerte`, 44 px y texto de 16 px. Con `aria-invalid="true"`, el borde pasa a `error` (variante `aria-invalid:` de Tailwind). No hay que repetir `[class.border-red-500]` en cada pantalla |
| `Campo` | `<app-campo>` | `etiqueta`, `para` (el id del control), `error` (texto o `null`), `ayuda` (opcional) | Dibuja el `<label for>`, proyecta el control con `<ng-content>` y muestra el error con `id="{para}-error"`, que es el id que las pantallas ya usan en `aria-describedby` |
| `Chip` | `button[appChip]` | `seleccionado` (booleano) | Botón píldora de 40 px de alto, más 4 px de separación, para llegar a 44 px de zona táctil. Pone `aria-pressed`, y si está seleccionado tiene fondo bordó y texto blanco. Se usa en los filtros del listado |
| `Logo` | `<app-logo>` | `tamanio`: `chico` o `grande` | El wordmark "BLEST" en Bodoni, con letras espaciadas. Es texto, no una imagen: se ve nítido y lo leen los lectores de pantalla (`aria-label="Blest Clothes"`) |

- **El aviso** (`shared/ui/aviso.ts`) pasa de `bg-neutral-900` a `bg-tinta`, con texto `fondo`. El "✓" se mantiene.
- **Tests:** cada pieza lleva su spec.
  - Que ponga las clases o el estado esperado según sus entradas.
  - Que `Campo` asocie el label y el error por id.
  - Que `Chip` cambie `aria-pressed`.
  - Que `Boton` deshabilitado no dispare el click.

## 4. Logo y favicon
- `public/favicon.svg`: la "B" en Bodoni, en blanco, sobre un cuadrado bordó con las esquinas redondeadas. Se dibuja como trazo (path), así no depende de que la fuente esté cargada.
- `index.html`: `<link rel="icon" type="image/svg+xml" href="favicon.svg">`. El `.ico` queda como respaldo.
- `<app-logo>` va en el login (grande) y en la cabecera del layout del panel (chico).

## 5. Aplicar al panel
Pantalla por pantalla, en el orden de las tareas:
- **Login:** el logo grande; usa `Campo`, `Entrada` y `Boton`; el aviso de "sesión expirada" usa los colores de alerta.
- **Layout:**
  - una cabecera con el logo chico;
  - la barra de abajo en `superficie`, y la pestaña activa en `marca`;
  - el fondo de la página pasa a `fondo`.
- **Inicio:** los textos y el error con "Reintentar" usan los tokens.
- **Listas:** el componente es uno solo para las tres, así que se cambia en un solo lugar. El selector de color nativo se mantiene.
- **Prendas:**
  - **Listado:** el buscador, los chips de filtro y las tarjetas (con borde `borde` y fondo `superficie`). El precio va en Jost 600. El estado "Activa" va en `marca` y "Inactiva" en `tinta-tenue`, siempre con texto.
  - **Edición:**
    - los campos, y el interruptor "Activa" en `marca`;
    - el botón "Borrar" como `peligro`;
    - "← Volver a Prendas" como `texto`.
  - **Variantes y fotos:** el mismo tratamiento.
- **El título de cada pantalla** ("Prendas", "Listas", "Ingresar") va en `font-serif`, a 28 px como mínimo. Ese es el detalle de "boutique" en el panel. El resto queda sobrio, en Jost.
- **Después de cada pantalla:** se buscan con `grep` las clases de colores de Tailwind que ya no existen (`neutral-`, `red-`, `amber-`, `green-`, `marca-[0-9]`). Tiene que dar cero, porque esas clases ya no generan nada y el elemento quedaría sin color.

## 6. Tests y verificación
- Los specs actuales de las pantallas buscan los elementos por texto, rol o `aria-label`, así que no deberían romperse. Si alguno usaba una clase de color, se cambia por la búsqueda por rol.
- Se suman los tests de los cinco componentes.
- `npm test` y `npm run build` en verde. Se compara el peso del bundle inicial antes y después: solo puede sumar el CSS de los `@font-face`, porque las fuentes son archivos aparte (CA-11).
- **Prueba manual a 360 px** (DevTools) en todas las pantallas del panel. Se revisa:
  - que no haya scroll horizontal ni textos cortados;
  - el foco con Tab;
  - que la fuente de respaldo se vea mientras cargan las fuentes, con la red lenta simulada ("Slow 4G").
- Al final: `/code-review`, la documentación al día, y el PR a `develop` con el CI en verde.

## 7. Conceptos nuevos (para explicar antes de cada tarea, si el usuario quiere)
- `@fontsource` y fuentes variables (los ejes `wght` y `opsz`), `font-display` y `unicode-range`.
- Borrar la paleta de Tailwind con `--color-*: initial` y usar nombres de tokens por función.
- Componentes con selector de atributo (`button[appBoton]`) y `host` para poner clases.
- `:focus-visible` y las variantes `aria-*` de Tailwind.
- El contraste WCAG: cómo se calcula y qué significan AA y AAA.

# Frontend: Angular 22 + Tailwind v4

Las reglas generales están en `../specs/constitution.md`. Lo más importante, **mobile-first**, está en §7.

## Comandos (desde `frontend/`)
- Desarrollo: `npm start` → http://localhost:4200
- Tests: `npm test` (Vitest) · Build: `npm run build`
- Generar: `npx ng g component features/<feature>/<nombre>`, `npx ng g service ...`, `npx ng g guard ...`, `npx ng g interceptor ...`

## Convenciones de Angular 22 (no usar patrones viejos)
- Componentes standalone: sin `NgModule`. La configuración global va en `app.config.ts`.
- **Zoneless:** el estado se maneja con `signal()`, `computed()` e `input()` / `output()`, no con propiedades mutables sueltas.
- En los templates se usa `@if`, `@for (x of xs; track x.id)` y `@switch`. Nunca `*ngIf` ni `*ngFor`.
- Los guards y los interceptores son **funciones** (`CanActivateFn`, `HttpInterceptorFn`).
- Los nombres de archivo y clase van sin sufijo: `prenda-card.ts` → `PrendaCard`. Los servicios usan `@Service()`.
- Las rutas de las features se cargan lazy (`loadComponent` / `loadChildren`).

## Estructura
```
src/app/
├── core/          auth, interceptores, guards, servicios globales
├── features/      una carpeta por feature (catalogo/, admin/...)
└── shared/ui/     componentes visuales reutilizables (botones, tarjetas...)
```
- Las pantallas no usan `HttpClient` directo: cada feature tiene su `*-api.ts` (`DashboardApi`, `ListasApi`, `PrendasApi`).
- Los errores del backend se muestran con `core/api/errores.ts`: `mensajeDeError` (el `detail` de los 4xx, o un mensaje genérico) y `erroresPorCampo` (los `errores` de un 400, para marcar cada campo).
- Ayudantes de los tests en `src/testing/`: `jwtDePrueba`, `prendaDePrueba` (admin), `prendaCatalogo` / `variante` (catálogo público) y `simularDialogo` / `apretarEscape` (hojas).
- En `shared/`: `formatearPrecio` ("$ 18.000"), las fechas en hora de Argentina (`fecha.ts`), `idDeUrl` y `esperarNavegacion` (para un buscador que escribe en la URL: no cancela un cambio de pantalla en curso).
- jsdom no implementa `showModal()` ni `close()` del `<dialog>`: el test que abra una hoja llama a `simularDialogo` en un `beforeAll`. El código de producción usa los nativos.
- **Los filtros, el período y las pestañas viven en la URL**, así recargar o volver los conserva.
- **Volver a una lista del panel:** `<a appVolverA="/admin/prendas">` o `VolverALista.ir()`, no `routerLink`. Si se entró desde la lista es el Atrás, que conserva los filtros. Los links de la lista llevan `[state]="desdeLaLista"`.
- **El Atrás con una hoja abierta cierra solo la hoja** (guard `atrasCierraHoja`, en `app.routes.ts`). Una ruta con hojas y filtros en la URL lleva `runGuardsAndResolvers: 'always'`.
- En los tests, para esperar una búsqueda se usa `vi.waitFor`, no una espera fija apenas más larga que la real: falla con la compu cargada.

## Marcos
`catalogo/layout` y `admin/layout` ponen el encabezado y la barra de abajo; las pantallas no los dibujan. Cada ruta les dice qué mostrar en su `data` (`app.routes.ts`): `MarcoCatalogo` (cinta, sin WhatsApp) y `EncabezadoPanel` (flecha para volver, título).
- El marco del panel no pone márgenes: los pone cada pantalla, porque las fotos llegan al borde.
- El catálogo cambia a la versión de computadora en `lg:` (1024 px). El panel sigue en una columna angosta.
- Si cambia el alto del encabezado o de la barra, hay que revisar el `scroll-padding` de `styles.css`: evita que lo enfocado con Tab quede tapado.
- Lo que está fijo abajo se esconde mientras el teclado del celular está abierto (`Teclado`). La barra y `app-accion-fija` ya lo hacen.

## Tailwind v4
- La configuración es CSS-first: el tema está en `src/styles.css` (`@theme`). **No existe `tailwind.config.js`.**
- **Solo existen los colores de Blest:** el `@theme` borra la paleta de Tailwind (`--color-*: initial`). Clases como `bg-neutral-100`, `text-red-600` o `bg-white` no generan nada. Se usan los tokens por función:
  - fondos: `fondo` y `superficie`;
  - texto: `tinta`, `tinta-suave` y `tinta-tenue`;
  - bordes: `borde` y `borde-fuerte`;
  - marca: `marca`, `marca-oscura`, `marca-suave` y `chocolate`;
  - texto sobre bordó: `blanco`;
  - estados: `error`, `exito` y `alerta`, cada uno con su `-suave`.
  
  El contraste de cada combinación está anotado en `styles.css`.
- Fuentes:
  - `font-sans` (Jost): todo, incluidos los nombres de las prendas y los precios;
  - `font-serif` (Bodoni Moda, en cursiva): la portada y los títulos, solo de 20 px para arriba;
  - `font-logo` (Gloock): solo el logo, con `<app-logo>`.
- Texto sobre una foto: `sombra-portada` o `sombra-categoria`, que aseguran el contraste aunque la foto sea blanca.
- Primero se escriben las clases sin prefijo (celular) y después las mejoras con `sm:`, `md:`, `lg:`.
- Nunca armar nombres de clase concatenando strings: Tailwind no los detecta.
- Si un bloque de clases se repite, se extrae un componente en `shared/ui/` (no usar `@apply`, que está permitido solo en los estilos base de `styles.css`, como `body`).
- **Componentes base de `shared/ui/`:** van como atributos sobre los elementos nativos, para que sigan siendo botones, inputs y enlaces de verdad:
  - `<button appBoton>` y `<a appBoton>`, con `variante` (`principal`, `secundario`, `peligro`, `peligro-lleno`, `texto`, `icono` o `icono-peligro`) y `ancho`;
  - `<input appEntrada>`, que también sirve para `select` y `textarea`;
  - `<button appChip [seleccionado] [tachado]>` (tachado: deshabilitado y tachado, para un talle sin stock);
  - `<app-campo etiqueta para [error]>`, que envuelve al control;
  - `<button appPestana [seleccionada]>` y `<a appPestana>`, dentro de una fila con `[appFilaDePestanas]`, que deja la elegida a la vista;
  - `<h1 appTitulo>` y `<h2 appTitulo="seccion">`, los títulos del panel;
  - `<input type="color" appMuestra>`.

  Y estos componentes:
  - `<app-miniatura [url] tamanio>`, la foto vertical de una prenda (`chica`, `grande` o `completa`), o un lugar neutro si es `null`;
  - `<app-icono nombre>`, siempre decorativo: el botón que solo tiene un ícono lleva `aria-label`;
  - `<app-contador>`, un número con − y +; `<app-pesos>`, la caja de un importe;
  - `<app-accion-fija>`, el botón principal fijo abajo. Mientras existe, el marco saca la barra. Va al final de la pantalla;
  - `<app-hoja>`, una hoja que sube desde abajo;
  - `<app-fallo (reintentar)>`, el error de carga de una pantalla del panel;
  - `<app-logo>`.

  El ejemplo de uso está en el comentario de cada uno.
  
  Una pantalla nueva los usa, no repite las clases.
- **Para confirmar algo en el panel:** `await Confirmacion.preguntar(...)`, nunca `window.confirm`. No frena el código: después del `await` hay que volver a leer los datos, que pueden haber cambiado. Para avisar que algo se guardó, `Avisos.mostrar(...)`.
- **A un componente base solo se le suman clases de ubicación** (`self-start`, `flex-1`, `mt-4`, `w-full`), nunca clases que compitan con las suyas (`px-*`, `min-h-*`, `text-*`, `bg-*`). Cuando dos clases tocan la misma propiedad, gana la que Tailwind generó después en el CSS, y ese orden no es confiable. Si hace falta otro aspecto, se agrega una variante al componente, como pasó con `icono`.

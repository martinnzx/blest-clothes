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
- Ayudantes de los tests en `src/testing/`: `jwtDePrueba`, `prendaDePrueba` (admin) y `prendaCatalogo` / `variante` (catálogo público).
- `shared/precio.ts`: `formatearPrecio` ("$ 18.000"), común al panel y al catálogo.
- jsdom no implementa `showModal()` ni `close()` del `<dialog>`: el test que lo abra los reemplaza en un `beforeAll` (ver `grilla.spec.ts`). El código de producción usa los nativos.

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
- Fuentes: `font-sans` (Jost, la de siempre) y `font-serif` (Bodoni Moda, solo de 20 px para arriba: logo, títulos y precios grandes).
- Primero se escriben las clases sin prefijo (celular) y después las mejoras con `sm:`, `md:`, `lg:`.
- Nunca armar nombres de clase concatenando strings: Tailwind no los detecta.
- Si un bloque de clases se repite, se extrae un componente en `shared/ui/` (no usar `@apply`).
- **Componentes base de `shared/ui/`:** van como atributos sobre los elementos nativos, para que sigan siendo botones, inputs y enlaces de verdad:
  - `<button appBoton>` y `<a appBoton>`, con `variante` (`principal`, `secundario`, `peligro`, `texto` o `icono`) y `ancho`;
  - `<input appEntrada>`, que también sirve para `select` y `textarea`;
  - `<button appChip [seleccionado] [tachado]>` (tachado: deshabilitado y tachado, para un talle sin stock);
  - `<app-campo etiqueta para [error]>`, que envuelve al control;
  - `<app-miniatura [url]>`, la foto cuadrada de 80 px de una prenda, o "Sin foto" si es `null`;
  - `<app-logo>`.
  
  Una pantalla nueva los usa, no repite las clases.
- **A un componente base solo se le suman clases de ubicación** (`self-start`, `flex-1`, `mt-4`, `w-full`), nunca clases que compitan con las suyas (`px-*`, `min-h-*`, `text-*`, `bg-*`). Cuando dos clases tocan la misma propiedad, gana la que Tailwind generó después en el CSS, y ese orden no es confiable. Si hace falta otro aspecto, se agrega una variante al componente, como pasó con `icono`.

# Spec: Identidad visual

**Estado:** ✅ terminada (PR #10, 2026-12-18) · aprobada el 2026-12-17 · **Rama:** `feature/identidad-visual`

## Objetivo
Darle a Blest una identidad visual propia antes de construir el catálogo público (003), y aplicarla al panel que ya existe. Hoy la app usa un rosa provisorio de Tailwind (`marca-*`) y la fuente del sistema, y se ve genérica.

La dirección elegida es **"A. Bordó satinado"**, del lienzo de propuestas (https://claude.ai/artifact/1sHsvct7sGqSGBNNgw9AzF). Se eligió el 2026-12-17 y puede cambiar más adelante. Por eso el diseño se arma de forma que cambiar los colores o las tipografías sea barato: un solo lugar, sin tocar las pantallas.

## De dónde sale
- **El Instagram de la marca (@blest_clothess):**
  - vestidos de fiesta, encaje y lentejuelas, en negro, bordó, chocolate y marfil;
  - el logo es un wordmark serif "BLEST".
- **El brief del usuario:**
  - estilo "boutique elegante";
  - clientas de 16 a 25 años, con un rango posible de 16 a 30;
  - precio accesible.

## Alcance

**Entra**
1. **Paleta:** los colores de la marca y los colores de estado, cargados como tokens en el `@theme` de Tailwind. Reemplazan al rosa provisorio. La base es:
   - Bordó `#6B1530`: la acción principal y la marca.
   - Tinta `#1C1215`: el texto.
   - Chocolate `#4A2C24`.
   - Rosa polvo `#EBC9CC`.
   - Fondo `#FBF7F5`.
   - Cada color lleva los tonos intermedios que hagan falta: bordes, texto secundario, fondos suaves.
   - Colores de estado (error y éxito) que combinen con la paleta.
2. **Tipografía:**
   - **Bodoni Moda** para el logo, los títulos y los precios.
   - **Jost** para los textos, los botones, los formularios y todo el panel.
   - Cada una con su escala de tamaños y sus pesos definidos.
   - Las fuentes se sirven desde el propio sitio, sin pedidos a Google Fonts, por privacidad y velocidad.
3. **Logo provisorio:** el wordmark "BLEST" en Bodoni Moda con letras espaciadas, como componente reutilizable. También en SVG, para el favicon y para compartir. Se puede rehacer más adelante.
4. **Componentes base** en `shared/ui/`, para no repetir clases en cada pantalla: botón (principal, secundario y de peligro), campo de formulario (con su etiqueta y su error), chip (de filtro o de selección) y el aviso que ya existe, adaptado.
5. **Aplicarlo al panel actual:** login, layout y barra de abajo, inicio, las tres listas y la gestión de prendas (listado, edición, variantes y fotos). Las pantallas no cambian lo que hacen, solo cómo se ven.

**No entra**
- El catálogo público (es la 003). Los tokens y los componentes quedan listos para usarlos ahí.
- Un logo definitivo hecho por un diseñador, o un modo oscuro.
- Cambiar el comportamiento de alguna pantalla, o sumar funcionalidad.

## Criterios de aceptación
- **CA-1:** Todos los colores de la app salen de los tokens del `@theme`. No quedan `pink`, `rose` ni `marca-*` del rosa provisorio, ni colores sueltos en hexadecimal dentro de las pantallas.
- **CA-2:** Cambiar un color o una tipografía de la marca se hace en un solo archivo, y se ve en todas las pantallas.
- **CA-3:** Todo texto cumple el contraste AA: 4,5:1, o 3:1 en textos de 24 px o más. Se comprueba para cada combinación de texto y fondo que se use.
- **CA-4:** Las fuentes cargan desde el propio sitio. Mientras cargan, el texto se ve con una fuente de respaldo (`font-display: swap`), sin quedar invisible.
- **CA-5:** El logo "BLEST" aparece en el login y en la cabecera del panel. El favicon es el de Blest.
- **CA-6:** Los botones, campos y chips de todo el panel usan los componentes de `shared/ui/`, y miden al menos 44 px de alto.
- **CA-7:** Los errores se siguen viendo como errores: con un color de estado de la paleta, y con texto, no solo con color.
- **CA-8:** El foco del teclado se ve en todos los elementos que se pueden tocar.
- **CA-9:** A 360 px no hay scroll horizontal ni textos cortados en ninguna pantalla del panel.
- **CA-10:** Los tests del frontend siguen en verde, incluidos los nuevos de los componentes, y el build compila.
- **CA-11:** El bundle inicial no crece más de lo que pesan las fuentes, y las fuentes no frenan la primera pantalla.

## Riesgos y decisiones abiertas (para el plan)
- **Cómo se alojan las fuentes:** decidido: con `@fontsource-variable/bodoni-moda` y `@fontsource-variable/jost`, ver el plan.
- **Qué tan fino es Bodoni en tamaños chicos:** los trazos finos de Bodoni se pierden en tamaños chicos, así que se usa solo de 20 px para arriba. Los precios chicos del panel van en Jost.
- **Cuántos tests de pantallas se rompen:** los tests que buscan elementos por clases de Tailwind pueden romperse al cambiar los estilos. Se buscan los elementos por rol o por texto.

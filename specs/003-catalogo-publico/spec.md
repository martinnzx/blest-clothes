# Spec 003: Catálogo público con filtros

**Estado:** ✅ aprobado (2026-12-18)

## Objetivo
Que una clienta, desde el celular y sin crear una cuenta, encuentre las prendas de Blest, vea sus fotos, precios y talles disponibles, y pueda compartir el link de una prenda o de una búsqueda. Es la vitrina que se enlaza desde Instagram, Facebook y WhatsApp. La compra sigue siendo por WhatsApp (004).

## Actores
- **Visitante:** cualquier persona, sin login. Es la única que usa estas pantallas.
- **Admin:** no gana pantallas nuevas. Lo que carga en la 002 (prendas activas, fotos, variantes) es lo que se ve acá.

## Qué se muestra (sobre el modelo de la 002)
No hay entidades nuevas. El catálogo lee `Prenda`, `Variante`, `FotoPrenda`, `Categoria`, `Talle` y `Color`, y le muestra a la visitante solo esto:

| Dato | Se muestra | Nunca se muestra |
|---|---|---|
| Prenda | nombre, descripción, categoría, precio, fotos | si está activa, fechas, prendas inactivas |
| Variante | talle, color y si hay o no | el número de stock |
| Stock bajo | "Última unidad" o "Últimas unidades" (RN-4) | cuántas quedan exactamente |

## Historias de usuario

### HU-003.1: Ver la grilla de prendas
**Como** visitante **quiero** ver las prendas apenas entro **para** encontrar algo que me guste sin pasos de más.

- **CA-1:** **Dado** que entro al catálogo (`/`), **cuando** se carga, **entonces** veo directamente la grilla de prendas activas con su portada, nombre y precio, de a 12. No hay una portada aparte.
- **CA-2:** **Dado** el celular (360 px), **cuando** veo la grilla, **entonces** hay 2 columnas de tarjetas, sin scroll horizontal. En pantallas más grandes entran más columnas.
- **CA-3:** **Dado** que hay más prendas, **cuando** llego al final y toco "Ver más", **entonces** se agregan las 12 siguientes debajo, sin perder las que ya veía. Si no hay más, el botón no aparece.
- **CA-4:** **Dado** una prenda sin stock en ninguna variante, **cuando** aparece en la grilla, **entonces** tiene la etiqueta "Sin stock" y va después de todas las que tienen stock (RN-3).
- **CA-5:** Las fotos de la grilla son las miniaturas, con `loading="lazy"`, `width` y `height`, y un texto alternativo con el nombre de la prenda.

### HU-003.2: Filtrar y buscar
**Como** visitante **quiero** filtrar por categoría, talle y color, y buscar por nombre, **para** ver solo lo que me sirve.

- **CA-6:** **Dado** la grilla, **cuando** la miro, **entonces** arriba hay chips de categoría que se deslizan de costado ("Todo", "Tops", "Jeans"…). Tocar una filtra la grilla. Solo aparecen las categorías que tienen al menos una prenda activa.
- **CA-7:** **Dado** que toco "Filtros", **cuando** se abre el panel (desde abajo, al alcance del pulgar), **entonces** puedo elegir uno o varios talles y uno o varios colores (círculos con su muestra), y aplicarlos.
- **CA-8:** **Dado** que elijo un talle o un color, **cuando** se aplica, **entonces** veo solo las prendas que tienen **stock** en ese talle o color (RN-5). Si elijo talle y color, la misma variante tiene que tener los dos con stock.
- **CA-9:** **Dado** que escribo en el buscador, **cuando** pasa un instante, **entonces** veo las prendas cuyo nombre contiene ese texto, sin importar mayúsculas ni tildes ("camperon" encuentra "Camperón").
- **CA-10:** Los filtros, la búsqueda y el orden se combinan entre sí. Se ve cuántos filtros hay activos y hay un botón "Limpiar filtros".
- **CA-11:** **Dado** que la combinación no tiene resultados, **cuando** se aplica, **entonces** veo un mensaje ("No encontramos prendas con estos filtros") y el botón "Limpiar filtros", nunca una pantalla vacía.

### HU-003.3: Ordenar
**Como** visitante **quiero** ordenar las prendas **para** ver primero lo nuevo o lo más barato.

- **CA-12:** **Dado** la grilla, **cuando** no elegí ningún orden, **entonces** aparecen primero las más nuevas (por fecha de alta).
- **CA-13:** **Dado** que elijo "Menor precio" o "Mayor precio", **cuando** se aplica, **entonces** la grilla se reordena. En todos los órdenes, las prendas sin stock siguen yendo al final (RN-3).

### HU-003.4: Ver el detalle de una prenda
**Como** visitante **quiero** ver una prenda en grande **para** decidir si la quiero.

- **CA-14:** **Dado** que toco una tarjeta, **cuando** se abre el detalle (`/prendas/:id`), **entonces** veo las fotos en grande (se pasan deslizando, con indicador de cuál es), el nombre, la categoría, el precio y la descripción.
- **CA-15:** **Dado** el detalle, **cuando** vuelvo atrás, **entonces** regreso a la grilla con los mismos filtros, y al menos a las mismas prendas cargadas.
- **CA-16:** **Dado** el detalle, **cuando** lo miro, **entonces** abajo queda reservado el lugar del botón "Consultar por WhatsApp", que se implementa en la 004.

### HU-003.5: Elegir talle y color
**Como** visitante **quiero** ver qué talles y colores hay **para** saber si está mi talle antes de consultar.

- **CA-17:** **Dado** el detalle, **cuando** lo miro, **entonces** veo los colores de la prenda como círculos con su muestra y los talles como chips, en el orden de los talles (S < M < L…).
- **CA-18:** **Dado** un talle o un color sin stock, **cuando** lo veo, **entonces** aparece **tachado** y no se puede elegir.
- **CA-19:** **Dado** que elijo un color, **cuando** se aplica, **entonces** los talles se actualizan: quedan tachados los que no tienen stock en ese color. Lo mismo al revés, si elijo primero el talle.
- **CA-20:** **Dado** que elegí talle y color, **cuando** a esa variante le quedan 1 o 2 unidades, **entonces** veo "Última unidad" o "Últimas unidades" (RN-4).
- **CA-21:** **Dado** una prenda sin stock en ninguna variante, **cuando** abro su detalle, **entonces** veo "Sin stock" y todos sus talles y colores tachados, pero la prenda se puede ver igual.
- **CA-22:** Los chips y círculos miden 44×44 px como mínimo y se pueden elegir con el teclado. El color elegido se distingue por algo más que el color (un borde o un tilde).

### HU-003.6: Compartir el link
**Como** dueña o visitante **quiero** compartir el link de una prenda o de una búsqueda **para** mandarlo por Instagram o WhatsApp.

- **CA-23:** **Dado** el detalle de una prenda, **cuando** copio la URL y la abro en otro celular, **entonces** se ve la misma prenda.
- **CA-24:** **Dado** una grilla filtrada, **cuando** copio la URL (por ejemplo, `/?categoria=tops&talle=M&orden=precio-asc`), **entonces** al abrirla se ven los mismos filtros, búsqueda y orden aplicados.
- **CA-25:** **Dado** el link de una prenda que se desactivó, se borró o no existe, **cuando** lo abro, **entonces** veo "Esta prenda ya no está disponible" y un botón para ir al catálogo, nunca un error técnico.

### HU-003.7: Sin errores mudos
- **CA-26:** **Dado** que el backend falla o no hay conexión, **cuando** cargo la grilla o el detalle, **entonces** veo un mensaje de error con el botón "Reintentar".
- **CA-27:** **Dado** que la grilla o el detalle están cargando, **cuando** espero, **entonces** veo un indicador de carga (por ejemplo, tarjetas grises), no una pantalla en blanco.

## Reglas de negocio
- **RN-1:** el catálogo muestra **solo prendas activas**. Una prenda inactiva no aparece en la grilla, ni en los filtros, ni por su link.
- **RN-2:** los endpoints públicos **nunca devuelven el número de stock**, solo si hay o no y si queda poco. Tampoco devuelven datos internos (activa, fechas de modificación). Son de solo lectura y no piden token.
- **RN-3:** una prenda está "sin stock" cuando todas sus variantes tienen stock 0. Las prendas sin stock se muestran con la etiqueta "Sin stock" y van al final, sea cual sea el orden elegido.
- **RN-4:** una variante tiene "pocas unidades" cuando su stock es 1 o 2. El umbral (2) es una constante del backend, fácil de cambiar.
- **RN-5:** los filtros de talle y color cuentan solo las variantes **con stock**. Una prenda sin stock no aparece al filtrar por talle o color, pero sí sin esos filtros.
- **RN-6:** la búsqueda es por nombre e ignora mayúsculas y tildes, igual que en el admin.
- **RN-7:** el tamaño de página es de 12 prendas.
- **RN-8:** las pantallas siguen la constitution §7: 360 px primero, 2 columnas en el celular, elementos de 44 px, rutas lazy, imágenes lazy con medidas, y la meta de Lighthouse mobile ≥ 90 en Performance y Accessibility.
- **RN-9:** el diseño sigue la identidad "Bordó satinado" y usa los componentes de `shared/ui/` (`appChip`, `appBoton`, `appEntrada`, `app-logo`). La referencia es el lienzo https://claude.ai/artifact/1sHsvct7sGqSGBNNgw9AzF.

## Fuera de alcance
- El botón "Consultar por WhatsApp" y el mensaje prearmado (004). Acá solo se le reserva el lugar.
- Carrito, favoritos, cuentas de clientas y pagos.
- URLs con el nombre de la prenda (`/prendas/12-top-morley`) y SEO avanzado (meta tags para compartir, sitemap): van al backlog.
- Etiquetas "Nuevo ingreso" u "Oferta" (siguen en el backlog).
- Filtro por rango de precio.
- Fotos por color (la 002 las dejó fuera).

## Preguntas resueltas (2026-12-18)
- [x] El stock exacto no se muestra. Con 1 o 2 unidades: "Última unidad" o "Últimas unidades".
- [x] Los talles y colores sin stock se muestran tachados y no se pueden elegir.
- [x] Las prendas sin stock siguen visibles con "Sin stock", al final del listado.
- [x] Filtros combinables por categoría, talle y color, más búsqueda por texto.
- [x] Orden por defecto: las más nuevas primero. También por precio, de menor a mayor y de mayor a menor.
- [x] Paginación con el botón "Ver más", de a 12.
- [x] Cada prenda tiene su URL (`/prendas/:id`) y los filtros viven en la URL.
- [x] El inicio es la grilla directo, con chips de categoría arriba.
- [x] La grilla va en 2 columnas en el celular: es una excepción a la constitution §7, registrada en `MEMORY.md`.
- [x] Los filtros de talle y color muestran solo las prendas con stock en ese talle o color (RN-5).
- [x] Las categorías sin prendas activas no aparecen en los chips (CA-6).
- [x] La búsqueda es solo por nombre (RN-6).

# Spec 002: Gestión de catálogo

**Estado:** ✅ aprobado (2026-12-14)

## Objetivo
Que la dueña pueda cargar y mantener al día, desde el celular, todo lo que vende: prendas con su categoría, precio, fotos y stock por talle y color. Esta feature es la base de las que vienen:
- el catálogo público (003) muestra estas prendas;
- WhatsApp (004) arma el mensaje con ellas;
- las ventas (005) descuentan este stock;
- el dashboard (006) avisa cuando está bajo.

## Actores
- **Admin:** la dueña, logueada (feature 001). Es la única que usa estas pantallas.
- **Visitante:** en esta feature no ve nada nuevo. Lo único que se hace público son las URLs de las fotos, que la 003 va a usar.

## Modelo de dominio

```
Categoria ◄──────── Prenda ────────► FotoPrenda (hasta 8, con orden)
  (lista plana)       │
                      └────────► Variante ────► Talle (con orden)
                                (stock)    └──► Color (con muestra)
```

| Entidad | Qué representa | Datos |
|---|---|---|
| **Categoria** | Tipo de prenda: tops, jeans, vestidos… | nombre (único) |
| **Talle** | Un talle disponible | nombre (único) y orden, para mostrar S < M < L |
| **Color** | Un color disponible | nombre (único) y muestra (código hex, ej. `#000000`) |
| **Prenda** | Lo que se vende y se muestra en el catálogo | nombre, descripción, categoría, precio (pesos enteros), activa sí/no, fechas de alta y de última modificación |
| **Variante** | Una combinación talle + color de una prenda | talle, color y stock (≥ 0). No se repite talle + color dentro de una misma prenda |
| **FotoPrenda** | Una foto de la prenda | orden. La primera es la portada |

Ejemplo: la prenda *"Top morley"*:
- Categoría: Tops. Precio: $ 18.000.
- Variantes: S negro (3), M negro (0), M blanco (5).
- Fotos: 4. La primera es la portada.

## Historias de usuario

### HU-002.1: Administrar categorías
**Como** admin **quiero** ver, crear, renombrar y borrar categorías **para** organizar mis prendas.

- **CA-1:** **Dado** que entro a Categorías, **cuando** se carga la pantalla, **entonces** veo la lista con la cantidad de prendas de cada una.
- **CA-2:** **Dado** que escribo un nombre nuevo, **cuando** guardo, **entonces** la categoría aparece en la lista. Si el nombre ya existe (sin importar mayúsculas), veo "Ya existe una categoría con ese nombre".
- **CA-3:** **Dado** una categoría, **cuando** la renombro, **entonces** el nombre nuevo se ve en todas sus prendas.
- **CA-4:** **Dado** una categoría con prendas, **cuando** intento borrarla, **entonces** el sistema no la borra y me dice "No se puede borrar: tiene N prendas". Si no tiene prendas, se borra después de pedirme confirmación.

### HU-002.2: Administrar talles
**Como** admin **quiero** administrar la lista de talles **para** usarlos en las variantes.

- **CA-5:** **Dado** que entro a Talles, **cuando** se carga la pantalla, **entonces** los veo en su orden (S, M, L…, 36, 38…).
- **CA-6:** Crear, renombrar, cambiar el orden y borrar siguen las mismas reglas que las categorías. Un talle que usa alguna variante no se puede borrar, y el mensaje dice en cuántas variantes está.

### HU-002.3: Administrar colores
**Como** admin **quiero** administrar los colores con su muestra **para** usarlos en las variantes y que se vean bien en el catálogo.

- **CA-7:** **Dado** que creo o edito un color, **cuando** guardo, **entonces** queda con su nombre y su muestra, y en la lista veo un círculo con ese color.
- **CA-8:** La muestra es obligatoria y tiene que ser un color válido (`#RRGGBB`). Crear, renombrar y borrar siguen las mismas reglas que los talles.

### HU-002.4: Cargar y editar una prenda
**Como** admin **quiero** cargar una prenda con sus datos **para** tenerla en el sistema.

- **CA-9:** **Dado** que completo nombre, categoría y precio (y, si quiero, la descripción), **cuando** guardo, **entonces** la prenda se crea **inactiva** y paso a su pantalla de edición para cargarle variantes y fotos.
- **CA-10:** **Dado** que falta un dato obligatorio, el precio no es un entero mayor que 0 o el nombre tiene más de 100 caracteres, **cuando** intento guardar, **entonces** no se guarda y se marca el campo con el error. Eso pasa tanto si lo detecta el formulario como si lo rechaza el backend.
- **CA-11:** **Dado** una prenda existente, **cuando** cambio sus datos y guardo, **entonces** los cambios quedan guardados y se actualiza la fecha de modificación.

### HU-002.5: Variantes y stock
**Como** admin **quiero** indicar qué talles y colores tengo de cada prenda y cuántas unidades **para** saber mi stock real.

- **CA-12:** **Dado** una prenda, **cuando** agrego una variante eligiendo talle, color y stock, **entonces** aparece en la lista de variantes de la prenda.
- **CA-13:** **Dado** que la prenda ya tiene esa combinación de talle y color, **cuando** intento agregarla de nuevo, **entonces** veo "Esa combinación de talle y color ya existe".
- **CA-14:** **Dado** una variante, **cuando** cambio su stock y guardo, **entonces** queda el número nuevo. El stock nunca puede ser negativo ni tener decimales.
- **CA-15:** **Dado** que el talle o el color que necesito no existe, **cuando** toco "Agregar nuevo" en el selector, **entonces** lo creo ahí mismo, sin salir de la prenda, y queda elegido.
- **CA-16:** **Dado** una variante, **cuando** la quito y confirmo, **entonces** desaparece de la prenda.

### HU-002.6: Fotos
**Como** admin **quiero** subir fotos de cada prenda desde el celular **para** mostrarlas en el catálogo.

- **CA-17:** **Dado** que estoy en la prenda, **cuando** toco "Agregar foto", **entonces** puedo sacar una foto con la cámara o elegirla de la galería. Mientras sube, veo que se está cargando.
- **CA-18:** **Dado** una foto que no es JPEG, PNG o WebP (aunque tenga una extensión que diga lo contrario) o que pesa más que el máximo permitido, **cuando** la subo, **entonces** se rechaza con un mensaje claro y no se guarda nada.
- **CA-19:** **Dado** que la prenda ya tiene 8 fotos, **cuando** intento agregar otra, **entonces** el sistema no me deja y me lo explica.
- **CA-20:** **Dado** varias fotos, **cuando** cambio su orden, **entonces** queda guardado y la primera pasa a ser la portada.
- **CA-21:** **Dado** una foto, **cuando** la borro y confirmo, **entonces** desaparece de la prenda y su archivo se elimina.
- **CA-22:** Las fotos se guardan achicadas y comprimidas: una versión grande y una miniatura. Cada una se puede ver por una URL pública, sin login.

### HU-002.7: Activar y desactivar una prenda
**Como** admin **quiero** decidir qué prendas están a la venta **para** que el catálogo muestre solo lo que corresponde.

- **CA-23:** **Dado** una prenda con al menos 1 foto y 1 variante, **cuando** la activo, **entonces** queda activa. La 003 va a mostrar solo las activas.
- **CA-24:** **Dado** una prenda sin fotos o sin variantes, **cuando** intento activarla, **entonces** no se activa y veo qué le falta.
- **CA-25:** **Dado** una prenda activa, **cuando** intento quitarle su última foto o su última variante, **entonces** el sistema no me deja y me sugiere desactivarla primero.
- **CA-26:** **Dado** una prenda activa, **cuando** la desactivo, **entonces** queda inactiva y conserva todos sus datos, variantes y fotos.

### HU-002.8: Borrar una prenda
**Como** admin **quiero** borrar una prenda que cargué por error **para** que no ensucie la lista.

- **CA-27:** **Dado** una prenda **inactiva**, **cuando** la borro y confirmo, **entonces** se eliminan para siempre la prenda, sus variantes y los archivos de sus fotos (borrado físico). Una prenda activa no muestra el botón Borrar. Si se intenta igual por la API, responde 409 con "Desactivala antes de borrarla". Cuando existan ventas (005), solo se va a poder borrar una prenda que nunca se vendió.

### HU-002.9: Encontrar una prenda
**Como** admin **quiero** encontrar rápido una prenda en el celular **para** actualizar su stock.

- **CA-28:** **Dado** que entro a Prendas, **cuando** se carga la pantalla, **entonces** veo tarjetas con la portada, el nombre, la categoría, el precio, si está activa y el stock total. Primero aparecen las modificadas más recientemente.
- **CA-29:** **Dado** que escribo en el buscador, **cuando** pasa un instante, **entonces** veo solo las prendas cuyo nombre contiene ese texto, sin importar mayúsculas ni tildes ("camperon" encuentra "Camperón").
- **CA-30:** **Dado** que elijo una categoría o el filtro activas/inactivas, **cuando** se aplica, **entonces** la lista se filtra. Los filtros se pueden combinar con la búsqueda.
- **CA-31:** **Dado** que hay más prendas de las que entran en una página, **cuando** llego al final, **entonces** puedo tocar "Ver más" para cargar las siguientes.

### HU-002.10: Panel sin errores mudos (arrastrado de la 001)
- **CA-32:** **Dado** que el backend falla al cargar el panel, **cuando** entro, **entonces** veo un mensaje de error en vez de una pantalla vacía. El panel pide sus datos por un servicio de la feature, no directo con `HttpClient`.

## Reglas de negocio
- **RN-1:** el stock de una variante es un entero ≥ 0, siempre (constitution, principio 5). Lo controlan el formulario, el backend y la base.
- **RN-2:** el precio es un entero mayor que 0, en pesos. No hay centavos.
- **RN-3:** los nombres de categoría, talle y color son únicos, sin importar mayúsculas. Los nombres de prenda pueden repetirse.
- **RN-4:** dentro de una prenda, la combinación talle + color es única.
- **RN-5:** una prenda nace inactiva. Solo puede estar activa si tiene al menos 1 foto y 1 variante.
- **RN-6:** no se borra una categoría, un talle ni un color que esté en uso.
- **RN-7:** una prenda tiene como máximo 8 fotos. La de orden 1 es la portada.
- **RN-8:** todo error que viene de la base (un duplicado, una referencia en uso) se responde con un mensaje claro (409) y nunca con un error 500 genérico.
- **RN-9:** todas estas pantallas siguen las reglas mobile-first de la constitution §7: tarjetas en el celular, botones de 44 px como mínimo y `inputmode="numeric"` en el precio y el stock.

## Datos iniciales
Se cargan al crear la base. Después la dueña los puede editar.
- **Categorías:** Tops, Pantalones, Jeans, Shorts, Minis, Vestidos, Buzos y camperas, Bodys.
- **Talles, en orden:** S, M, L, XL, Único, 36, 38, 40, 42, 44, 46.
- **Colores:** Negro, Blanco, Gris, Beige, Marrón, Azul, Verde, Rojo, Bordó, Rosa, Lila, Uva, cada uno con su muestra.

## Fuera de alcance
- El catálogo público y sus filtros (003).
- El precio de costo (está en el backlog), el código interno (SKU) y el material como campo aparte.
- Subcategorías, o una prenda en varias categorías.
- Precio distinto por variante.
- Fotos asociadas a un color.
- Historial de movimientos de stock.
- Etiquetas "Nuevo ingreso" u "Oferta" (están en el backlog).

## Preguntas resueltas (2026-12-14)
- [x] La entidad se llama `Prenda`.
- [x] Las categorías son una lista plana.
- [x] Las variantes son talle + color, con stock propio.
- [x] Talles y colores son listas administrables. Los colores llevan muestra.
- [x] Se pueden crear talles y colores desde el formulario de la prenda.
- [x] Las fotos son de la prenda: hasta 8, la primera es la portada.
- [x] La prenda tiene un solo precio, en pesos enteros.
- [x] El stock se edita directo, sin historial.
- [x] La baja es activa o inactiva. Para activar hace falta 1 foto y 1 variante.
- [x] Las listas en uso no se pueden borrar.
- [x] Datos iniciales: categorías, talles y colores.
- [x] Los nombres de prenda se pueden repetir.
- [x] El listado del admin tiene búsqueda, filtro por categoría y filtro activas/inactivas.
- [x] El borrado es físico y solo para prendas inactivas, con confirmación.
- [x] La búsqueda ignora mayúsculas y tildes.
- [x] Los talles iniciales no incluyen XS ni XXL. Los colores iniciales incluyen Uva y no incluyen Celeste.

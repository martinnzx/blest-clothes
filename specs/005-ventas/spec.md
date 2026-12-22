# Spec 005: Registro de ventas

**Estado:** ✅ aprobada (2026-12-21)

## Objetivo
Que la dueña registre cada venta desde el celular, en pocos toques, y que el stock baje solo. Hoy las ventas se cierran por WhatsApp y quedan solo en su cabeza: no hay forma de saber cuánto se vendió, y el stock hay que bajarlo a mano. Con la 005 queda un historial de ventas, y ese historial es la base del dashboard (006) y del cálculo de ganancia (007).

## Actores
- **Dueña (admin):** la única que registra, consulta y anula ventas. Todo pasa en el panel, con login.
- **Visitante:** no ve nada nuevo. Solo nota que el catálogo refleja el stock después de cada venta.

## Entidades (visión de negocio)
| Entidad | Qué guarda |
|---|---|
| **Venta** | fecha de la venta (la elige la dueña), momento en que se cargó, estado (registrada o anulada), subtotal, total cobrado y medio de pago opcional |
| **Detalle de venta** | la variante vendida, la cantidad y una copia del nombre de la prenda, el talle, el color y el precio unitario del momento en que se carga |

## Historias de usuario

### HU-005.1: Registrar una venta
**Como** admin **quiero** registrar una venta desde el celular **para** que quede anotada y el stock baje solo.

- **CA-1:** **Dado** el panel, **cuando** miro la barra de abajo, **entonces** veo la sección "Ventas", y desde ahí puedo tocar "Nueva venta".
- **CA-2:** **Dado** una venta nueva, **cuando** busco una prenda por nombre, **entonces** veo las que coinciden (sin importar mayúsculas ni tildes) con su foto y su precio, y al elegir una veo sus talles y colores con el stock de cada combinación.
- **CA-3:** **Dado** una combinación sin stock, **cuando** la miro, **entonces** aparece como "Sin stock" y no la puedo elegir.
- **CA-4:** **Dado** que elegí una combinación, **cuando** la agrego, **entonces** entra a la venta con cantidad 1. Puedo cambiar la cantidad, sin pasarme del stock, y quitarla.
- **CA-5:** **Dado** una venta con una prenda agregada, **cuando** agrego otra, **entonces** las dos quedan en la misma venta. Si agrego la misma combinación, suma cantidad en vez de repetirse.
- **CA-6:** **Dado** una venta con prendas, **cuando** confirmo, **entonces** la venta queda registrada, baja el stock de cada variante, veo un aviso y vuelvo a la lista de ventas.
- **CA-7:** **Dado** una venta sin prendas, **cuando** la miro, **entonces** no la puedo confirmar.
- **CA-8:** **Dado** que toco dos veces "Confirmar", **cuando** se procesa, **entonces** se registra una sola venta.
- **CA-25:** **Dado** una venta nueva, **cuando** la abro, **entonces** la fecha ya viene puesta en hoy, y no tengo que tocarla para confirmar.
- **CA-26:** **Dado** que me olvidé de cargar una venta de ayer, **cuando** cambio la fecha a ayer y confirmo, **entonces** queda con esa fecha y suma en los totales de ese día. No puedo elegir una fecha futura.

### HU-005.2: Total y medio de pago
**Como** admin **quiero** anotar lo que cobré de verdad **para** que los números coincidan con la plata que entró.

- **CA-9:** **Dado** una venta con prendas, **cuando** la armo, **entonces** el total se calcula solo con los precios actuales y las cantidades.
- **CA-10:** **Dado** que hice un descuento, **cuando** cambio el total a mano, **entonces** se guarda el total que escribí, y también el subtotal calculado.
- **CA-11:** **Dado** que cambié el total a mano, **cuando** agrego o quito una prenda, **entonces** el total se vuelve a calcular y un texto me avisa que revise el descuento.
- **CA-12:** **Dado** una venta, **cuando** la confirmo, **entonces** puedo haber elegido "Efectivo", "Transferencia" o nada: el medio de pago es opcional.

### HU-005.3: El stock nunca miente
- **CA-13:** **Dado** una venta de varias prendas, **cuando** a una no le alcanza el stock, **entonces** no se registra nada, no baja ningún stock y el mensaje dice qué prenda, talle y color falló y cuántas quedan. Lo que ya cargué no se pierde.
- **CA-14:** **Dado** que queda 1 unidad y llegan dos ventas a la vez, **cuando** se procesan, **entonces** una se registra y la otra recibe el error de stock. El stock nunca queda negativo.
- **CA-15:** **Dado** que una venta deja una variante en 0, **cuando** una clienta abre el catálogo, **entonces** la ve sin stock, con las reglas de la 003.

### HU-005.4: Consultar las ventas
**Como** admin **quiero** ver las ventas anteriores **para** no depender de mi memoria.

- **CA-16:** **Dado** que entro a Ventas, **cuando** carga, **entonces** veo tarjetas ordenadas por fecha de venta, de la más nueva a la más vieja (en el mismo día, primero la última cargada), con fecha, total, cantidad de prendas y si está anulada. Con "Ver más" cargo las siguientes.
- **CA-17:** **Dado** la lista, **cuando** elijo "Hoy", "Esta semana", "Este mes" o "Todas", **entonces** se filtra y veo la cantidad y el total cobrado de ese período, sin contar las anuladas.
- **CA-18:** **Dado** una venta, **cuando** la abro, **entonces** veo cada prenda con talle, color, cantidad y precio, el subtotal, el total cobrado y el medio de pago.
- **CA-19:** **Dado** una venta vieja, **cuando** cambio el nombre o el precio de esa prenda, **entonces** la venta sigue mostrando los datos que tenía cuando se cargó.
- **CA-20:** **Dado** que todavía no hay ventas o que falla la carga, **cuando** entro, **entonces** veo un mensaje que lo explica y, si falló, un botón "Reintentar".

### HU-005.5: Anular una venta
**Como** admin **quiero** anular una venta mal cargada o devuelta **para** que el stock y los totales queden bien.

- **CA-21:** **Dado** una venta registrada, **cuando** la anulo y confirmo, **entonces** queda como "Anulada", vuelve el stock de todas sus prendas y deja de sumar en los totales. No se borra del historial.
- **CA-22:** **Dado** una venta anulada, **cuando** intento anularla de nuevo, **entonces** el sistema no me deja y el stock no cambia.

### HU-005.6: Proteger lo que ya se vendió
- **CA-23:** **Dado** una prenda con ventas, **cuando** intento borrarla, **entonces** no se borra y el mensaje me sugiere dejarla inactiva (completa el CA-27 de la 002).
- **CA-24:** **Dado** una variante con ventas, **cuando** intento quitarla, **entonces** no se quita y el mensaje me sugiere dejar su stock en 0. Una variante que nunca se vendió se puede quitar como hasta ahora (CA-16 de la 002).
- **CA-27:** **Dado** una variante, **cuando** bajo su stock a mano y se guarda, **entonces** veo en esa fila un aviso que pregunta si fue una venta y me lleva a "Nueva venta". No bloquea el cambio: si era una corrección, lo ignoro.
- **CA-28:** **Dado** que tengo abierta una prenda y mientras tanto cambió su stock (por ejemplo, por una venta), **cuando** guardo un stock a mano, **entonces** no se pisa el cambio: veo cuál es el stock actual y decido de nuevo.

## Reglas de negocio
- **RN-1:** registrar y anular son operaciones de todo o nada (constitution, principio 5).
- **RN-2:** la cantidad es un entero mayor que 0. El precio unitario lo pone el backend, con el precio de la prenda al cargar la venta (si antes era otro, se corrige el total, CA-10): no se confía en el que manda el frontend.
- **RN-3:** el total cobrado es un entero mayor que 0, en pesos. Puede ser distinto del subtotal.
- **RN-4:** una venta no se edita. Si está mal, se anula y se carga de nuevo.
- **RN-5:** se puede vender una prenda inactiva: que no esté en el catálogo no impide venderla.
- **RN-6:** la fecha de la venta es un día, sin hora: por defecto hoy, y puede ser anterior (desde 2020, para atajar errores al escribir el año) pero no futura. "Hoy", "Esta semana" (de lunes a domingo) y "Este mes" usan esa fecha y la hora de Argentina.
- **RN-7:** una venta anulada cuenta como venta para el CA-23 y el CA-24, porque sigue en el historial.
- **RN-8:** solo un admin con login accede a las ventas. Las pantallas siguen la constitution §7.
- **RN-9:** una venta común (una prenda, sin descuento) se tiene que poder registrar con una mano y en pocos toques.
- **RN-10:** el stock baja cuando se carga la venta, no en la fecha elegida. Las ventas se cargan siempre como venta: el stock a mano se toca solo para reponer o corregir. Si la dueña ya lo bajó a mano, cargar la venta lo descuenta dos veces: para evitarlo están el aviso del CA-27 y otro en "Nueva venta" al elegir una fecha anterior.

## Fuera de alcance
- La ganancia y el precio de costo (feature 007).
- El dashboard, los más vendidos y las alertas de stock (006).
- Datos de la clienta, envíos, señas, cuotas y pagos online.
- Anular solo una parte de una venta: se anula entera y se carga de nuevo.
- Historial de los cambios de stock hechos a mano.

## Preguntas resueltas (2026-12-21)
- [x] Se hacen la 005 y la 006.
- [x] El total se puede cambiar a mano (CA-10).
- [x] El medio de pago se guarda y es opcional (CA-12).
- [x] La ganancia queda para una feature futura (007).
- [x] La fecha se puede elegir, con hoy por defecto y sin fechas futuras (CA-25, CA-26, RN-6).
- [x] Una variante con ventas no se puede quitar: queda con stock 0 (CA-24).
- [x] La lista se filtra por hoy, esta semana, este mes o todas (CA-17).
- [x] El stock se sigue editando a mano para reponer y corregir, con un aviso cuando baja (CA-27, RN-10).
- [x] Los medios de pago son solo efectivo y transferencia.

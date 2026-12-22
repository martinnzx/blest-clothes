# Spec 006: Dashboard y alertas de stock bajo

**Estado:** ✅ aprobada (2026-12-22)

## Objetivo
Que la dueña, apenas entra al panel, vea qué se está por quedar sin stock y cuánto vendió, sin buscarlo. Hoy el inicio del panel es un saludo con tres botones: para saber si falta un talle hay que abrir prenda por prenda, y para saber qué se vende más no hay forma. La 006 usa los datos que ya existen (el stock de la 002 y las ventas de la 005): no le pide a la dueña que cargue nada nuevo.

## Actores
- **Dueña (admin):** la única que ve el dashboard. Está en el panel, con login.
- **Visitante:** no ve nada nuevo.

## Datos (visión de negocio)
No hay entidades nuevas. Todo se calcula al momento con lo que ya está guardado:

| Dato | De dónde sale |
|---|---|
| **Alerta de stock** | las variantes con 2 unidades o menos de las prendas activas |
| **Ventas de hoy y del mes** | la cantidad y el total cobrado de las ventas no anuladas |
| **Más vendidas** | las unidades vendidas de cada prenda en el mes, en ventas no anuladas |

## Historias de usuario

### HU-006.1: El inicio del panel
**Como** admin **quiero** ver lo importante apenas entro **para** no tener que buscarlo.

- **CA-1:** **Dado** que entro al panel, **cuando** carga el inicio, **entonces** veo en este orden: el botón "Registrar una venta", las alertas de stock, las ventas de hoy y del mes, las más vendidas del mes y, al final, "Cargar una prenda". El botón "Ver mis prendas" se quita, porque "Prendas" ya está en la barra.
- **CA-2:** **Dado** cualquier pantalla del panel, **cuando** miro la barra de abajo, **entonces** veo "Inicio", "Prendas", "Ventas", "Listas" y "Salir". "Inicio" me lleva al dashboard y se marca como activa solo cuando estoy ahí.
- **CA-3:** **Dado** un celular de 320 o 360 px, **cuando** miro la barra, **entonces** los cinco botones entran sin cortarse, sin scroll horizontal y con al menos 44×44 px cada uno.

### HU-006.2: Alertas de stock bajo
**Como** admin **quiero** saber qué se agotó o está por agotarse **para** reponer a tiempo.

- **CA-4:** **Dado** una prenda activa con una variante de 2 unidades o menos, **cuando** miro las alertas, **entonces** veo la prenda una sola vez, con su foto, su nombre y cada talle y color en alerta: "Agotado", "Queda 1" o "Quedan 2". Las variantes con 3 o más no aparecen.
- **CA-5:** **Dado** varias prendas en alerta, **cuando** las miro, **entonces** primero están las que tienen alguna variante con 1 o 2 unidades y después las que solo tienen variantes agotadas. Dentro de cada grupo van por nombre.
- **CA-6:** **Dado** más de 5 prendas en alerta, **cuando** carga el inicio, **entonces** veo las primeras 5, cuántas son en total y un botón "Ver todas", que muestra el resto en la misma pantalla.
- **CA-7:** **Dado** una alerta, **cuando** la toco, **entonces** se abre esa prenda, donde puedo cambiar el stock.
- **CA-8:** **Dado** que repuse el stock de una variante a 3 o más, **cuando** vuelvo al inicio, **entonces** su alerta ya no está.
- **CA-9:** **Dado** una prenda inactiva, **cuando** miro las alertas, **entonces** no aparece, aunque no tenga stock.
- **CA-10:** **Dado** que ninguna prenda activa tiene stock bajo, **cuando** miro las alertas, **entonces** veo un mensaje que dice que no hay nada para reponer.

### HU-006.3: Ventas de hoy y del mes
**Como** admin **quiero** ver cuánto vendí **para** saber cómo viene el negocio.

- **CA-11:** **Dado** que hay ventas, **cuando** miro el inicio, **entonces** veo dos tarjetas, "Hoy" y "Este mes", cada una con el total cobrado y la cantidad de ventas. Los números son los mismos que muestra la sección Ventas para ese período.
- **CA-12:** **Dado** que no hubo ventas en el período, **cuando** miro su tarjeta, **entonces** veo "$ 0" y "0 ventas".
- **CA-13:** **Dado** una de las dos tarjetas, **cuando** la toco, **entonces** se abre Ventas con ese período ya elegido.
- **CA-14:** **Dado** que anulé una venta, **cuando** vuelvo al inicio, **entonces** ya no suma en las tarjetas ni en las más vendidas.

### HU-006.4: Las más vendidas del mes
**Como** admin **quiero** saber qué prendas se venden más **para** decidir qué reponer.

- **CA-15:** **Dado** que hubo ventas este mes, **cuando** miro las más vendidas, **entonces** veo hasta 5 prendas, de más a menos unidades, con su foto, su nombre y las unidades vendidas. Se suman todos los talles y colores de la prenda. Si empatan, van por nombre.
- **CA-16:** **Dado** una de las más vendidas, **cuando** la toco, **entonces** se abre esa prenda.
- **CA-17:** **Dado** una prenda vendida que ahora está inactiva, **cuando** miro las más vendidas, **entonces** aparece igual, con la etiqueta "Inactiva".
- **CA-18:** **Dado** que este mes no hubo ventas, **cuando** miro la sección, **entonces** veo un mensaje que lo dice.

### HU-006.5: Cuando algo falla o los datos cambiaron
- **CA-19:** **Dado** que los datos están cargando, **cuando** miro el inicio, **entonces** veo que se están cargando, y "Registrar una venta" y "Cargar una prenda" ya se pueden tocar.
- **CA-20:** **Dado** que falla la carga, **cuando** miro el inicio, **entonces** veo un mensaje con "Reintentar" y los dos botones siguen funcionando. Nunca se muestran ceros ni "nada para reponer" si los datos no llegaron.
- **CA-21:** **Dado** que salí a otra sección y cambié algo, **cuando** vuelvo al inicio, **entonces** los datos se cargan de nuevo.
- **CA-22:** **Dado** que dejé el inicio abierto y me fui a otra app, **cuando** vuelvo (aunque sea al día siguiente), **entonces** los datos se actualizan solos, sin borrar mientras tanto lo que se veía.
- **CA-23:** **Dado** que esa actualización falla, **cuando** miro el inicio, **entonces** siguen los últimos datos, con un aviso de que pueden estar desactualizados y el botón "Reintentar".
- **CA-24:** **Dado** que había una venta a medio confirmar y se registra o se anula con el inicio abierto, **cuando** termina, **entonces** los datos se actualizan solos, igual que en la lista de ventas.
- **CA-25:** **Dado** que mi sesión venció, **cuando** se cargan o se actualizan los datos, **entonces** voy al login, como en el resto del panel.

## Reglas de negocio
- **RN-1:** stock bajo es **2 unidades o menos** por variante (talle y color), con el mismo número para todas las prendas. Coincide con el aviso de "Últimas unidades" del catálogo público.
- **RN-2:** las alertas cuentan solo prendas activas. Para dejar de ver la alerta de una prenda que no se va a reponer, se la desactiva.
- **RN-3:** "Hoy" y "Este mes" usan la fecha de la venta y la hora de Argentina, igual que en la 005 (RN-6). "Este mes" es el mes calendario: arranca de cero el día 1.
- **RN-4:** las ventas anuladas no cuentan en ningún número.
- **RN-5:** las más vendidas se ordenan por unidades, no por plata: con el total cambiado a mano, no se sabe cuánto se cobró por cada prenda. Se muestran con el nombre y la foto actuales de la prenda.
- **RN-6:** el dashboard solo consulta: nunca cambia el stock ni las ventas.
- **RN-7:** solo un admin con login accede a los datos. La pantalla sigue la constitution §7.

## Fuera de alcance
- La ganancia y el precio de costo (007).
- Gráficos, comparación con meses anteriores y elegir otro período.
- Exportar a CSV (backlog).
- Un límite de stock bajo distinto por prenda, o que se cambie desde el panel.
- Silenciar la alerta de una sola variante.
- Avisos por email, WhatsApp o notificaciones del celular.
- Cambiar el stock desde el dashboard: se hace en la prenda.

## Preguntas resueltas (2026-12-22)
- [x] Pocas unidades es 2 o menos (RN-1).
- [x] El dashboard es la pantalla de inicio del panel, con un botón "Inicio" en la barra (CA-1, CA-2).
- [x] Las más vendidas son las 5 primeras del mes actual, por unidades (CA-15).
- [x] Las alertas cuentan solo prendas activas (CA-9, RN-2).
- [x] Primero van las que están por agotarse y después las agotadas (CA-5).
- [x] Se quita el botón "Ver mis prendas" del inicio (CA-1).

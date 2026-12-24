# Revisión del código: Rediseño visual

Guía para revisar la feature antes del PR a `develop`. Alcanza con este archivo y los que nombra: no hace falta ningún chat anterior.

## Estado (2026-12-23)
- Rama `feature/rediseno-visual`, subida a GitHub y al día con `develop`. Sin PR.
- Todo lo escribió **Claude Code** (excepción pedida por el usuario; ver "Roles" en `AGENTS.md`). Por eso conviene que la mire también **Antigravity**.
- Tests en verde: 388 de frontend y 299 de backend. El build compila.
- La prueba manual está terminada, en un iPhone 13 y en la compu. **No se probó en un Android de verdad.**
- Ya hubo un `/code-review` de la feature completa, con 3 hallazgos corregidos (T17, en `tasks.md`). **Lo que cambió después de ese review todavía no lo revisó nadie.**

## Quién revisa qué
Por turnos, nunca los dos a la vez:

| Turno | Quién | Qué | Cómo ver los cambios |
|---|---|---|---|
| 1 | **Antigravity** | La feature completa | `git diff develop...HEAD -- backend/src frontend/src` |
| 2 | **Claude Code**, en una sesión nueva | Los arreglos de la prueba manual, y los que salgan del turno 1 | `git diff f50ed52..HEAD -- frontend/src` |

La feature completa son unos 125 archivos de frontend y 23 de backend. Conviene ir por partes: backend, `shared/`, catálogo y panel.

## Reglas para el que revisa
1. Leer antes `AGENTS.md`, `specs/constitution.md`, `backend/AGENTS.md`, `frontend/AGENTS.md`, y `spec.md` y `plan.md` de esta carpeta. Las decisiones ya tomadas están en `MEMORY.md` (2026-12-22): no se rediscuten sin un motivo nuevo.
2. **Revisar no es arreglar:** no se cambia código ni se hacen commits. Los hallazgos se anotan abajo.
3. Cada hallazgo se comprueba en el código antes de anotarlo, con un caso concreto: qué hace la persona y qué sale mal. Sin ese caso, no va.
4. El usuario decide qué se corrige. Los arreglos los hace Claude Code, cada uno con su test, salvo que el usuario diga otra cosa.

## Dónde mirar con más cuidado
**Lo nuevo, que nadie revisó** (desde `f50ed52`):
- **`shared/ui/atras-cierra-hoja.ts`:** con una hoja abierta, el Atrás la cierra y no cambia de pantalla. Usa `canceledNavigationResolution: 'computed'`, que vale para toda la app (`app.config.ts`). ¿Hay algún camino que deje la URL distinta de la pantalla, el historial corrido o el scroll perdido?
- **`shared/ui/confirmacion.ts`:** cambió cuándo una pregunta se contesta sola con "no". ¿Puede quedar una abierta en otra pantalla, o confirmarse algo que no se tocó?
- **`admin/layout/volver-a-lista.ts`:** la flecha es el Atrás del navegador si se entró desde la lista. ¿Puede sacar a la dueña del panel, o llevarla a otra pantalla?
- **`shared/ui/teclado.ts`:** esconde la barra y el botón fijo si lo que se ve de la página se achica más de 120 px. ¿Puede quedar escondida sin teclado? Mirar sobre todo Android.
- **`catalogo/buscador.ts`:** un campo provisorio toma el foco para que el iPhone abra el teclado. ¿Puede quedar en la página?

**Lo más delicado de lo anterior:**
- **El stock que se guarda solo** (`admin/prendas/editar/variantes/`): no se puede perder, duplicar ni pisar una venta.
- **"Nueva venta"** (`admin/ventas/nueva/`): cortar la conexión, recargar, volver con el Atrás o tocar dos veces no puede registrar la venta dos veces.
- **Backend:** `GET /api/public/inicio` y las tarjetas del catálogo no pueden mostrar prendas inactivas ni el número de stock (RN-4). Los tres tamaños de cada foto se guardan y se borran juntos.

## Ya se sabe: no anotarlo
- La portada es provisoria, una imagen lisa (`public/portada.svg`). La foto definitiva la carga el usuario más adelante.
- Los pedidos sobre ventas (número, motivo de anulación, devoluciones) van en la 009 (`specs/roadmap.md`).
- `styles.css` no cumple con Prettier desde antes de esta etapa.
- Tres tests del panel esperan 350 ms a algo que tarda 300, y pueden fallar con la compu muy cargada (`prendas/lista/lista.spec.ts` y dos en `ventas/nueva/nueva.spec.ts`). Está en los pendientes chicos del roadmap.
- `impeccable detect` marca el fondo crema y la cursiva de Bodoni: son del diseño aprobado.

## Cómo probar
- Backend: `cd backend && ./mvnw verify` (necesita Docker).
- Frontend: `cd frontend && npm test -- --watch=false` y `npm run build`.
- Para verla andando, "Para arrancar el entorno", en `specs/roadmap.md`.

## Hallazgos
Un renglón por hallazgo, del más grave al más leve. Gravedad: **alta** (pierde datos, cobra mal o deja algo inusable), **media** (falla visible con salida) o **baja**. Estado: pendiente, corregido o descartado, con el motivo.

### Turno 1: Antigravity
_Sin hacer._

| # | Gravedad | Archivo y línea | Qué pasa, con un caso concreto | Estado |
|---|---|---|---|---|

### Turno 2: Claude Code
_Sin hacer._

| # | Gravedad | Archivo y línea | Qué pasa, con un caso concreto | Estado |
|---|---|---|---|---|

## Qué pedirle a cada uno
**A Antigravity:**
> Leé `specs/rediseno-visual/revision.md` y hacé el turno 1: revisá la feature completa. No cambies código: anotá los hallazgos en ese archivo y contame un resumen.

**A Claude Code, en una sesión nueva:**
> Leé `specs/rediseno-visual/revision.md` y hacé el turno 2. Después mostrame juntos los hallazgos de los dos turnos y decidimos qué corregir.

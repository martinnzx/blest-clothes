# Blest Clothes: contexto para agentes de IA

App web de gestión de stock + catálogo público para **Blest Clothes**, un emprendimiento de ropa femenina que vende por Instagram, Facebook y WhatsApp. No hay pagos online: las clientas consultan y compran por WhatsApp.

Este archivo es la **fuente única** de contexto para cualquier agente (Claude Code, Antigravity u otro). Claude Code lo lee a través de `CLAUDE.md`, que lo importa y suma solo lo propio de Claude.

## Antes de hacer cualquier cosa
1. Leer `specs/constitution.md`: principios, stack y convenciones. Son obligatorios.
2. Leer `MEMORY.md`: las decisiones ya tomadas. No se rediscuten sin motivo nuevo.
3. Leer `specs/roadmap.md`, **empezando por la sección "▶️ Próxima sesión"**, que dice dónde quedamos y qué sigue, y después la carpeta de la feature en curso (`specs/<nnn-nombre>/`). Al cerrar cada sesión, actualizar esa sección.
4. **Antes de tocar `backend/` o `frontend/`, leer su `AGENTS.md`** (`backend/AGENTS.md`, `frontend/AGENTS.md`): tienen los comandos y las convenciones de cada lado.

## ⚠️ Mobile-first es la prioridad n.º 1
Las clientas **y la dueña** usan la app casi siempre desde el celular. Toda pantalla, incluido el panel admin, se diseña y prueba primero a 360 px. Las reglas concretas están en `specs/constitution.md` §7.

## Roles: dos agentes, una feature
El trabajo se reparte entre dos agentes que trabajan **por turnos** sobre la misma rama (nunca editan a la vez):

| Etapa | Quién | Qué hace |
|---|---|---|
| Planificar | **Claude Code** | `spec.md`, `plan.md` y `tasks.md`, cada uno aprobado por el usuario. |
| Implementar | **Antigravity** | Una tarea de `tasks.md` por vez, con sus tests. |
| Revisar y cerrar | **Claude Code** | Code review de la feature completa y cierre de toda la documentación antes del PR. |

### Si sos el planificador
- Cada tarea de `tasks.md` tiene que poder tomarse **sin el contexto del chat**: qué archivos toca, qué hacer, cómo se prueba (comando) y cuándo está terminada. El formato está en `specs/constitution.md` §6.
- Marcar con 💡 las tareas que traen un concepto nuevo.

### Si sos el implementador
Para cada tarea, en este orden:
1. **Preguntarle al usuario qué conceptos de la tarea no conoce** y explicarlos en el chat cuando él dé el sí: qué es, por qué se usa acá, alternativas y errores comunes.
2. Implementar **solo esa tarea**, siguiendo `plan.md` y los `AGENTS.md`.
3. Correr los tests que indica la tarea (y los del lado que se tocó: `./mvnw verify` o `npm test`).
4. Tildar la tarea en `tasks.md` y anotar debajo el resultado: tests, hallazgos y cualquier diferencia con el plan.
5. Registrar en `MEMORY.md` las decisiones tomadas con el usuario durante la tarea, con su motivo.
6. Esperar a que el usuario revise antes de pasar a la siguiente.

El implementador **no cambia `spec.md` ni `plan.md`**. Si algo no está en el plan o el plan no funciona, lo anota en `tasks.md` y lo consulta con el usuario: no lo decide solo.

## Flujo de trabajo (Spec-Driven Development)
`spec.md` (qué y por qué) → `plan.md` (cómo) → `tasks.md` (pasos chicos) → implementación tarea por tarea.
- No se escribe código de una feature sin `spec.md` y `plan.md` aprobados por el usuario.
- Se implementa **una tarea por vez** y se tilda en `tasks.md` al terminar.
- Toda decisión técnica relevante se registra en `MEMORY.md`.
- **La documentación se mantiene siempre al día:** cada decisión o hallazgo importante (inconsistencias, configuraciones de GitHub, pendientes) se registra en el momento, en el archivo que corresponda (`MEMORY.md`, `specs/roadmap.md`, `specs/constitution.md`, los `AGENTS.md`), y viaja en la misma rama que el cambio.
- **⚠️ IMPORTANTÍSIMO: al terminar una feature, una tarea o cualquier hito importante** (una prueba manual, un code review, abrir o mergear un PR, cerrar una sesión), se revisa y actualiza **toda** la documentación del proyecto **antes** del commit o del PR. No se da nada por terminado con la documentación vieja. Lista para revisar:
  - `specs/<nnn-nombre>/tasks.md`: tareas tildadas y resultado anotado (pruebas, hallazgos, PR).
  - `specs/roadmap.md`: la sección "▶️ Próxima sesión" (dónde quedamos, qué sigue, cantidad de tests, estado de la rama y del PR), la tabla del MVP y los pendientes chicos.
  - `MEMORY.md`: toda decisión nueva, con su motivo.
  - `specs/constitution.md` y los `AGENTS.md` (raíz, backend, frontend), si cambió alguna regla, comando, convención o pieza común.
  - Las secciones de estado ("Dónde quedamos", "Lo primero de la próxima sesión", la tabla del MVP) se **reescriben** para que digan el estado real: no alcanza con agregar un párrafo de "En curso" abajo de un texto viejo. La regla también está en `specs/constitution.md` §6.
- Cada tema nuevo va en una **rama nueva desde `develop`**, nunca en una rama ya mergeada.

## Forma de trabajar con el usuario
- Es estudiante avanzado (Analista Programador), con perfil backend Java/Spring y Angular de la facultad. El proyecto es para aprender y para su portfolio.
- **Antes de implementar un concepto nuevo, se le explica en el chat**: qué es, por qué se usa acá, alternativas y errores comunes.
- Aprueba cada cambio manualmente: proponer cambios chicos y fáciles de revisar.
- `docs/learning/` tiene sus apuntes de conceptos aprendidos: es **local** (está en `.gitignore`) y no se sube al repo.

## Orca
Se trabaja con **Orca**, en **un solo workspace: el principal** (`D:\Proyectos\Sistema Blest`), con una terminal de Claude Code y otra de Antigravity. Los dos ven los mismos archivos, así que el traspaso es por los archivos de `specs/`, no por el chat.
- Para empezar una feature se cambia de rama con git en ese mismo workspace (`git switch develop`, `git pull`, `git switch -c feature/<nnn-nombre>`). Orca muestra el workspace con el nombre de la rama activa.
- No se crean worktrees nuevos: les falta lo que no está en git (`.env`, `docs/learning/`, `node_modules`). Solo se usaría uno para trabajar dos ramas a la vez, por ejemplo un arreglo urgente con una feature a medio hacer.

## Estructura
```
backend/    Spring Boot (Java 21), tiene su propio AGENTS.md
frontend/   Angular, tiene su propio AGENTS.md
specs/      constitution, roadmap y una carpeta por feature
docs/learning/  apuntes de conceptos aprendidos (local, no versionado)
MEMORY.md   registro de decisiones
```

## Comandos
- Primera vez: `cp .env.example .env`
- Base de datos local: `docker compose up -d` (Postgres en **localhost:5433**)
- Backend: `cd backend && ./mvnw spring-boot:run` (activa el profile `dev`, http://localhost:8080/actuator/health) · tests: `./mvnw verify` (necesita Docker corriendo, por Testcontainers)
- Frontend: `cd frontend && npm start` · tests: `npm test` · build: `npm run build`

## CI
`.github/workflows/ci.yml` corre los tests y el build del backend y del frontend en cada PR a `develop` o `main`. No se mergea con el CI en rojo.

## Ramas
`main` = producción · `develop` = desarrollo · `feature/<nnn-nombre>` sale de `develop` y vuelve por PR. Nunca se commitea directo en `main`.

## No hacer
- No commitear secretos (`.env`, claves JWT, credenciales). Usar variables de entorno.
- No modificar migraciones Flyway ya aplicadas: crear una nueva.
- No agregar dependencias ni librerías sin justificarlo y anotarlo en `MEMORY.md`.
- No hacer commits ni push sin que el usuario lo pida.
- No agregar atribución de IA en commits ni PRs (nada de `Co-Authored-By` de un agente, ni "Generated with ...").
- No editar `AGENTS.md` ni `CLAUDE.md` sin que el usuario lo pida (incluye comandos que agregan reglas solos, como `/learn` de Antigravity).
- No salir del alcance de la tarea actual: si aparece algo nuevo, se anota en el roadmap o el backlog.

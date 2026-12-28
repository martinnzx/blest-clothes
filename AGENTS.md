# Blest Clothes: contexto para agentes de IA

App web de gestión de stock + catálogo público para **Blest Clothes**, un emprendimiento de ropa femenina que vende por Instagram, Facebook y WhatsApp. No hay pagos online: las clientas consultan y compran por WhatsApp.

Este archivo es la **fuente única** de cómo trabajan los agentes (Claude Code, Antigravity u otro). Claude Code lo lee a través de `CLAUDE.md`, que lo importa.

**⚠️ Mobile-first es la prioridad n.º 1:** las clientas **y la dueña** usan la app casi siempre desde el celular. Toda pantalla, incluido el panel, se diseña y prueba primero a 360 px (`specs/constitution.md` §7).

## Qué leer
1. **Siempre:** este archivo y `specs/roadmap.md`, que dice dónde quedamos y qué sigue.
2. **Para planificar, implementar o revisar:** `specs/constitution.md` (reglas), `MEMORY.md` (decisiones vigentes) y la carpeta de la feature en curso, `specs/<nnn-nombre>/`.
3. **Antes de tocar `backend/` o `frontend/`:** su `AGENTS.md`, con los comandos y las convenciones de cada lado.
4. **Solo para saber el porqué de algo viejo:** `specs/historial.md` y las carpetas de features cerradas. Describen lo que se decidió en su momento, que puede haber cambiado.

Las decisiones de `MEMORY.md` no se rediscuten sin un motivo nuevo. Si dos archivos se contradicen, no elegir: avisarle al usuario.

## Flujo y roles
`spec.md` (qué y por qué) → `plan.md` (cómo) → `tasks.md` (pasos chicos) → implementación → revisión → PR a `develop`.

| Etapa | Quién | Qué hace |
|---|---|---|
| Planificar | **Claude Code** | `spec.md`, `plan.md` y `tasks.md`. El usuario aprueba cada uno antes del siguiente. |
| Implementar | **Antigravity** | Una tarea de `tasks.md` por vez, con sus tests. |
| Revisar y cerrar | **Claude Code** | Code review de la feature completa, documentación y PR. |

- No se escribe código de una feature sin `spec.md` y `plan.md` aprobados.
- Los dos agentes trabajan **por turnos** sobre la misma rama: nunca editan a la vez. No ven el chat del otro: el traspaso es por los archivos.
- El usuario puede pedir una excepción a los roles. Vale solo para esa feature.

### Si sos el planificador
- Cada tarea tiene que poder tomarse **sin el contexto del chat**, con el formato de `specs/constitution.md` §6.
- La spec y el plan dicen qué pasa cuando algo falla a mitad de camino: se corta la conexión, se sale de la pantalla, se recarga, o los datos cambiaron en otro lado.
- Marcar con 💡 las tareas que traen un concepto nuevo.

### Si sos el implementador
Para cada tarea, en este orden:
1. **Preguntarle al usuario qué conceptos de la tarea no conoce** y explicarlos en el chat cuando dé el sí: qué es, por qué se usa acá, alternativas y errores comunes.
2. Implementar **solo esa tarea**, siguiendo `plan.md`.
3. Correr los tests que indica la tarea y los del lado que se tocó (`./mvnw verify` o `npm test`). Si cambió una pantalla, probarla a 360 px.
4. Actualizar la documentación que le toca (tabla de abajo).
5. Esperar a que el usuario revise y dé el sí para el commit. Recién entonces, la tarea siguiente.

El implementador **no cambia `spec.md` ni `plan.md`**. Si el plan no cubre algo o no funciona, lo anota en `tasks.md` y lo consulta con el usuario: no lo decide solo.

## ⚠️ Documentación siempre al día
Es el contexto de la próxima sesión: si queda vieja, se arranca con información falsa. No se da nada por terminado con la documentación vieja.

| Archivo | Qué contiene | Quién lo actualiza y cuándo |
|---|---|---|
| `specs/<nnn-nombre>/tasks.md` | Tareas tildadas y su resultado: tests, hallazgos, diferencias con el plan | Quien hizo la tarea, al terminarla |
| `MEMORY.md` | Decisiones **vigentes**, con fecha y motivo | Quien la tomó con el usuario, en el momento |
| `specs/roadmap.md` | Estado actual, qué sigue y pendientes | Implementador: el avance ("En curso") y los pendientes que encuentre. Claude Code: el archivo completo, al cerrar un hito |
| `specs/constitution.md` | Reglas del proyecto | Claude Code, con el sí del usuario |
| `AGENTS.md` y `CLAUDE.md` (todos) | Cómo trabajan los agentes y convenciones de cada lado | Solo si el usuario lo pide o lo aprueba |

- Un **hito** es cerrar una feature, una prueba manual, un code review, abrir o mergear un PR, o cerrar una sesión.
- Se actualiza **antes** del commit o del PR, y viaja en la misma rama que el cambio.
- **Se reescribe lo viejo**, no se agrega un párrafo abajo. Lo terminado sale del roadmap: el detalle ya está en su `tasks.md`.
- **Cada dato vive en un solo archivo.** Los demás lo enlazan.
- Si una decisión reemplaza a otra, en `MEMORY.md` queda solo la nueva. La anterior se copia a `specs/historial.md`, arriba de todo, con la fecha y el motivo del cambio.

## Ramas, commits y PR
- Cada tema va en una **rama nueva desde `develop`** (`feature/<nnn-nombre>`, `fix/...`, `docs/...`), nunca en una ya mergeada. Vuelve a `develop` por PR, con el CI en verde. El flujo completo está en `specs/constitution.md` §3.
- **Un commit por tarea** (`feat(009): ... (T03)`). El agente que la hizo lo propone cuando el usuario la revisó, y lo hace solo con su sí. Lo mismo para el push y el PR.
- El merge del PR lo hace el usuario.
- Sin atribución de IA en commits ni PRs (nada de `Co-Authored-By` de un agente, ni "Generated with ...").

## Forma de trabajar con el usuario
- Es estudiante avanzado (Analista Programador), con perfil backend Java/Spring y Angular de la facultad. El proyecto es para aprender y para su portfolio.
- Aprueba cada cambio manualmente: proponer cambios chicos y fáciles de revisar.
- Quiere que le cuestionen las ideas cuando hay un motivo, no que le digan que sí a todo.

## Entorno
- Se trabaja con **Orca** en un solo workspace, el principal (`D:\Proyectos\Sistema Blest`), con una terminal por agente. Las ramas se cambian con git ahí mismo.
- No se crean worktrees: les falta lo que no está en git (`.env`, `docs/learning/`, `node_modules`). La única excepción es trabajar dos ramas a la vez, por ejemplo un arreglo urgente.

```
backend/          Spring Boot (Java 21), con su AGENTS.md
frontend/         Angular, con su AGENTS.md
specs/            constitution, roadmap, historial y una carpeta por feature
docs/learning/    apuntes de conceptos (local, no versionado)
MEMORY.md         decisiones vigentes
```

### Comandos
- Primera vez: `cp .env.example .env`
- Base de datos: abrir Docker Desktop y `docker compose up -d` (Postgres en **localhost:5433**)
- Backend: `cd backend && ./mvnw spring-boot:run` → http://localhost:8080/actuator/health · tests: `./mvnw verify` (necesita Docker)
- Frontend: `cd frontend && npm start` → http://localhost:4200 (panel en `/admin/login`) · tests: `npm test` · build: `npm run build`
- Admin de desarrollo: `admin@blest.local` / `admin-dev-123`
- CI: `.github/workflows/ci.yml` corre los tests y el build de los dos lados en cada PR a `develop` o `main`.

## No hacer
- No commitear secretos (`.env`, claves JWT, credenciales). Usar variables de entorno.
- No modificar migraciones Flyway ya aplicadas: crear una nueva.
- No agregar dependencias sin justificarlo y anotarlo en `MEMORY.md`.
- No editar `AGENTS.md` ni `CLAUDE.md` con comandos que agregan reglas solos, como `/learn` de Antigravity.
- No salir del alcance de la tarea: si aparece algo nuevo, se anota en los pendientes del roadmap.

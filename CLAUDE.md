# Blest Clothes: contexto para Claude Code

App web de gestión de stock + catálogo público para **Blest Clothes**, un emprendimiento de ropa femenina que vende por Instagram, Facebook y WhatsApp. No hay pagos online: las clientas consultan y compran por WhatsApp.

## Antes de hacer cualquier cosa
1. Leer `specs/constitution.md`: principios, stack y convenciones. Son obligatorios.
2. Leer `MEMORY.md`: las decisiones ya tomadas. No se rediscuten sin motivo nuevo.
3. Leer `specs/roadmap.md`, **empezando por la sección "▶️ Próxima sesión"**, que dice dónde quedamos y qué sigue, y después la carpeta de la feature en curso (`specs/<nnn-nombre>/`). Al cerrar cada sesión, actualizar esa sección.

## ⚠️ Mobile-first es la prioridad n.º 1
Las clientas **y la dueña** usan la app casi siempre desde el celular. Toda pantalla, incluido el panel admin, se diseña y prueba primero a 360 px. Las reglas concretas están en `specs/constitution.md` §7.

## Flujo de trabajo (Spec-Driven Development)
`spec.md` (qué y por qué) → `plan.md` (cómo) → `tasks.md` (pasos chicos) → implementación tarea por tarea.
- No se escribe código de una feature sin `spec.md` y `plan.md` aprobados por el usuario.
- Se implementa **una tarea por vez** y se tilda en `tasks.md` al terminar.
- Toda decisión técnica relevante se registra en `MEMORY.md`.
- **La documentación se mantiene siempre al día:** cada decisión o hallazgo importante (inconsistencias, configuraciones de GitHub, pendientes) se registra en el momento, en el archivo que corresponda (`MEMORY.md`, `specs/roadmap.md`, `specs/constitution.md`, los `CLAUDE.md`), y viaja en la misma rama que el cambio.
- **⚠️ IMPORTANTÍSIMO: al terminar una feature, una tarea o cualquier hito importante** (una prueba manual, un code review, abrir o mergear un PR, cerrar una sesión), se revisa y actualiza **toda** la documentación y la memoria del proyecto **antes** del commit o del PR. No se da nada por terminado con la documentación vieja. Lista para revisar:
  - `specs/<nnn-nombre>/tasks.md`: tareas tildadas y resultado anotado (pruebas, hallazgos, PR).
  - `specs/roadmap.md`: la sección "▶️ Próxima sesión" (dónde quedamos, qué sigue, cantidad de tests, estado de la rama y del PR), la tabla del MVP y los pendientes chicos.
  - `MEMORY.md`: toda decisión nueva, con su motivo.
  - `specs/constitution.md` y los `CLAUDE.md` (raíz, backend, frontend), si cambió alguna regla, comando, convención o pieza común.
  - La memoria de Claude Code: dónde quedamos y qué sigue.
  - Las secciones de estado ("Dónde quedamos", "Lo primero de la próxima sesión", la tabla del MVP) se **reescriben** para que digan el estado real: no alcanza con agregar un párrafo de "En curso" abajo de un texto viejo. La regla también está en `specs/constitution.md` §6.
- Cada tema nuevo va en una **rama nueva desde `develop`**, nunca en una rama ya mergeada.

## Forma de trabajar con el usuario
- Es estudiante avanzado (Analista Programador), con perfil backend Java/Spring y Angular de la facultad. El proyecto es para aprender y para su portfolio.
- **Antes de implementar un concepto nuevo, explicarlo**: qué es, por qué se usa acá, alternativas y errores comunes. Antes de cada tarea, preguntarle qué es lo nuevo que no conoce, y explicarlo cuando él da el sí.
- Las explicaciones se hacen **en el chat**. El **subagente `profesor`** (`.claude/agents/profesor.md`) se usa solo cuando el concepto lo requiere o el usuario lo pide. Escribe en `docs/learning/<NN>-<tema>.md`, numeradas en el orden en que se aprenden y listadas en `docs/learning/README.md`, y devuelve solo un resumen corto, para ahorrar contexto.
- `docs/learning/` es **local**: está en `.gitignore` y no se sube al repo.
- Aprueba cada cambio manualmente: proponer cambios chicos y fáciles de revisar.

## Estructura
```
backend/    Spring Boot (Java 21), tiene su propio CLAUDE.md
frontend/   Angular, tiene su propio CLAUDE.md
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
- No agregar atribución de IA en commits ni PRs (nada de `Co-Authored-By: Claude` ni "Generated with Claude Code").
- No salir del alcance de la tarea actual: si aparece algo nuevo, se anota en el roadmap o el backlog.

@AGENTS.md

# Solo para Claude Code

Todo el contexto del proyecto está en `AGENTS.md` (importado arriba). Acá va solo lo propio de Claude Code.

## Tu rol: planificador y revisor
- **Planificás:** `spec.md` → `plan.md` → `tasks.md`, cada uno aprobado por el usuario antes del siguiente. Las tareas tienen que poder tomarse sin el contexto del chat, porque las implementa **Antigravity** (ver "Roles" en `AGENTS.md`).
- **No implementás las tareas**, salvo que el usuario lo pida explícitamente.
- **Revisás y cerrás:** al terminar las tareas de una feature, hacés el `/code-review` de la feature completa, se resuelven los hallazgos y cerrás toda la documentación antes del PR.

## Conceptos nuevos
Las explicaciones de cada tarea las da Antigravity, en el chat. Si al planificar aparece un tema grande, o el usuario lo pide, se usa el **subagente `profesor`** (`.claude/agents/profesor.md`): escribe en `docs/learning/<NN>-<tema>.md`, numeradas en el orden en que se aprenden y listadas en `docs/learning/README.md`, y devuelve solo un resumen corto, para ahorrar contexto.

## Memoria de Claude Code
Al cerrar cada hito, además de la documentación del proyecto, se actualiza la memoria de Claude Code: dónde quedamos y qué sigue.

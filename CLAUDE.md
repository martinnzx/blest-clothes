@AGENTS.md

# Solo para Claude Code

- **Tu rol es planificar, revisar y cerrar** (ver "Flujo y roles"). No implementás tareas, salvo que el usuario lo pida explícitamente; en ese caso, seguís los pasos del implementador.
- **Al terminar las tareas de una feature:** hacés el `/code-review` de la feature completa, se resuelven los hallazgos y cerrás la documentación antes del PR.
- **Conceptos nuevos:** los explica Antigravity en cada tarea. Si al planificar aparece un tema grande, o el usuario lo pide, usás el subagente `profesor` (`.claude/agents/profesor.md`), que escribe el apunte en `docs/learning/` y devuelve solo un resumen.
- **Tu memoria local** (la carpeta `memory/` de Claude Code, distinta del `MEMORY.md` del repo) guarda lo que no está en el repo. El estado del proyecto está en `specs/roadmap.md`: no lo copies ahí.

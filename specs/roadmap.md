# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-11)
**Dónde quedamos:** la Fase 0 está terminada. Estamos en la feature 001 (auth admin), en la rama `feature/001-auth-admin`: implementada, probada a mano y revisada con `/code-review` (T01 a T17: 30 tests de backend y 34 de frontend). Está en un PR a `develop`; cuando el CI esté en verde y el usuario lo mergee, sigue la tarea de identidad visual y después la feature 002.

**Pendientes del usuario en GitHub:**
- [x] Protección de `develop` y `main`: checks del CI obligatorios y sin review obligatoria (ver `MEMORY.md`).
- [ ] Borrar la rama remota `feature/000-setup`, que ya está mergeada. Recomendado: activar *Settings → General → "Automatically delete head branches"*.

**Ajustes chicos de documentación (detectados por el profesor):**
- [ ] `backend/CLAUDE.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta (hay que pasar la variable o cambiar ambos).
- [ ] `frontend/CLAUDE.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.

**Primero:** repasar dudas. El profesor se mejoró (explica desde cero, en lenguaje simple) y los 6 apuntes de la Fase 0 en `docs/learning/` se reescribieron con ese estilo (sdd, maven-wrapper, spring-profiles, angular-cli, tailwind-css, github-actions). Responder las preguntas del usuario antes de avanzar. Pendientes de apunte propio cuando se usen: signals en detalle, `@if`/`@for`, rutas lazy con guards.

**Después: feature 001 (auth admin).** Su `spec.md` ya está aprobado.
1. ✅ Rama `feature/001-auth-admin` creada desde `develop`.
2. ✅ Apuntes del profesor en `docs/learning/`: autenticacion-y-autorizacion, spring-security, jwt-y-bcrypt, flyway-migraciones y angular-interceptor-y-guard. Al usuario le falta leer el último, el de interceptor y guard.
   - ✅ Resuelto en el plan: se corrigió la constitution §3 (el login es público) y la admin se crea al arrancar, desde variables de entorno.
3. ✅ `plan.md` aprobado (decisiones en `MEMORY.md`).
4. ✅ T01 a T16 listas. T17: code review resuelto, falta mergear el PR con el CI en verde. Pendiente: probar en un celular real antes de pasar `develop` a `main`. El login es la primera pantalla real, así que va mobile-first (constitution §7).

**Para arrancar el entorno:** abrir Docker Desktop y correr `docker compose up -d` (Postgres en el puerto 5433).

## Fase 0: Fundaciones ✅
| Tarea | Estado |
|-------|--------|
| Documentos base (`CLAUDE.md`, `MEMORY.md`, constitution, roadmap) | ✅ |
| Instalar Docker Desktop (WSL2) | ✅ |
| `git init` + `.gitignore` + ramas `main`/`develop` + repo en GitHub | ✅ |
| Proyecto Spring Boot vacío que compila (`backend/`) | ✅ |
| Proyecto Angular vacío que compila (`frontend/`) | ✅ |
| `docker-compose.yml` con PostgreSQL | ✅ |
| CI básico en GitHub Actions | ✅ |
| PR #1 `feature/000-setup` → `develop` | ✅ |

## MVP
| # | Feature | Carpeta | Estado |
|---|---------|---------|--------|
| 001 | Auth admin (en PR a `develop`) | `specs/001-auth-admin/` | 🔨 |
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | ⬜ |
| — | **Identidad visual** (antes de la 003): paleta real de Blest (acordada con la dueña), tipografía y logo en el `@theme` de `styles.css`, y componentes base en `shared/ui/` (botón, input, tarjeta) | — | ⬜ |
| 003 | Catálogo público con filtros | `specs/003-catalogo-publico/` | ⬜ |
| 004 | Botón WhatsApp con mensaje prearmado | `specs/004-whatsapp/` | ⬜ |
| 005 | Registro de ventas | `specs/005-ventas/` | ⬜ |
| 006 | Dashboard y alertas de stock bajo | `specs/006-dashboard/` | ⬜ |

**Hito:** al terminar la 003 y la 004, la app ya se puede usar con clientas reales.

## Fase 6: Deploy
- Elegir el hosting (gratuito o VPS) y anotarlo en `MEMORY.md`.
- Pasar las imágenes a almacenamiento en la nube.
- Dominio y HTTPS.
- README de portfolio con capturas y demo.

## Backlog (después del MVP)
- Archivar prendas en vez de borrarlas (soft delete)
- Etiquetas "Nuevo ingreso" y "Oferta", precio promocional
- Exportar el stock y las ventas a CSV
- Preview linda al compartir el link de una prenda (Open Graph)
- PWA (instalar la app en el celular)
- Varios usuarios admin
- Límite de intentos de login (bloqueo temporal tras varios fallos). **Hacerlo antes del deploy (Fase 6).**

# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-11)
**Dónde quedamos:** la Fase 0 está terminada y mergeada en `develop` (PR #1, con el CI en verde).

**Pendientes del usuario en GitHub:**
- [x] Protección de `develop`: checks del CI obligatorios y sin review obligatoria (ver `MEMORY.md`).
- [ ] Protección de `main`: hoy exige 1 review (imposible siendo uno solo) y no exige los checks. Aplicar la misma regla que en `develop`.
- [ ] Borrar la rama remota `feature/000-setup`, que ya está mergeada. Recomendado: activar *Settings → General → "Automatically delete head branches"*.

**Ajustes chicos de documentación (detectados por el profesor):**
- [ ] `backend/CLAUDE.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta (hay que pasar la variable o cambiar ambos).
- [ ] `frontend/CLAUDE.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.

**Primero:** repasar dudas. El profesor se mejoró (explica desde cero, en lenguaje simple) y los 6 apuntes de la Fase 0 en `docs/learning/` se reescribieron con ese estilo (sdd, maven-wrapper, spring-profiles, angular-cli, tailwind-css, github-actions). Responder las preguntas del usuario antes de avanzar. Pendientes de apunte propio cuando se usen: signals en detalle, `@if`/`@for`, rutas lazy con guards.

**Después: feature 001 (auth admin).** Su `spec.md` ya está aprobado.
1. Crear la rama `feature/001-auth-admin` desde `develop`.
2. Listar los conceptos nuevos (Spring Security, JWT, BCrypt, migraciones Flyway, interceptor y guard funcional de Angular) y preguntar cuáles explica el subagente `profesor`.
3. Escribir `specs/001-auth-admin/plan.md` en *plan mode* y que el usuario lo apruebe.
4. Escribir `tasks.md` e implementar tarea por tarea. El login es la primera pantalla real, así que va mobile-first (constitution §7).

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
| 001 | Auth admin (spec ✅ aprobado, falta el plan) | `specs/001-auth-admin/` | 📝 |
| 002 | Gestión de catálogo (categorías, prendas, variantes, fotos) | `specs/002-gestion-catalogo/` | ⬜ |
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

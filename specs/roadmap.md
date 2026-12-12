# Roadmap

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Próxima sesión (actualizado 2026-12-11)
### Dónde quedamos
La **feature 001 (login de la admin) está terminada** en la rama `feature/001-auth-admin`:
- implementada (T01 a T17);
- probada a mano por el usuario;
- revisada con `/code-review`, con los 4 hallazgos resueltos.

Tests: 30 de backend y 34 de frontend. El **PR #4 a `develop`** está abierto con el CI en verde. El usuario va a decidir cuándo mergearlo; puede ser antes o después de la explicación.

### ⭐ LO PRIMERO de la próxima sesión (pedido explícito del usuario)
El usuario pidió que **lo primero sea una explicación de lo que se implementó en cada tarea (T01 a T17)**. No terminó de entender todo y estaba cansado. Antes de avanzar con cualquier otra cosa:
1. Explicar **tarea por tarea**, en el orden de `specs/001-auth-admin/tasks.md`, con el estilo del profesor:
   - desde cero, en lenguaje simple y con las analogías de los apuntes (el portero, la pulsera, la picadora);
   - mostrando el **código real** de cada tarea y qué parte de la spec (CA) cumple.
2. Cómo hacerlo, sugerido:
   - el subagente `profesor` escribe `docs/learning/feature-001-recorrido.md` (puede partirlo en backend y frontend si queda largo);
   - en el chat, ir de a una tarea o bloque y responder las dudas antes de pasar a la siguiente.
3. El usuario todavía no leyó `docs/learning/angular-interceptor-y-guard.md`. Le sirve como base para entender las T11 a T13.
4. **No arrancar nada nuevo** hasta que el usuario diga que entendió.

### Qué se hizo el 2026-12-11 (para tener contexto)
- **Subagente `profesor` mejorado:** explica desde cero, sin tecnicismos de más. Se reescribieron los 6 apuntes de la Fase 0 y se sumaron 5 nuevos para la 001 (autenticacion-y-autorizacion, spring-security, jwt-y-bcrypt, flyway-migraciones, angular-interceptor-y-guard).
- **Protección de `develop` y `main`:** checks del CI obligatorios, sin review obligatoria. Regla nueva: **rama nueva por tema**, nunca reusar una rama ya mergeada.
- **Regla del usuario:** toda decisión o hallazgo importante se registra en el momento en `MEMORY.md`, el roadmap, la constitution o los `CLAUDE.md` (está en `CLAUDE.md`).
- **Feature 001 completa:**
  - el plan y las decisiones (localStorage, JWT oficial de Spring, admin creada al arrancar);
  - 17 tareas con un commit cada una;
  - los arreglos del code review (`dev` ya no es el profile por defecto, rutas `/admin/**`, login trabado, header del 401).

  El detalle está en `MEMORY.md` y en `specs/001-auth-admin/tasks.md`.
- **Estrategia visual decidida:** la identidad visual va antes de la feature 003 y el pulido fino al final (ver `MEMORY.md`).

### Después de la explicación, en este orden
1. Si todavía no está mergeado, **mergear el PR #4** (el CI ya está en verde) y borrar la rama.
2. **Probar en un celular real** antes de pasar `develop` a `main`. Se levanta con `npx ng serve --host 0.0.0.0` y el celular tiene que estar en el mismo Wi-Fi.
3. **Tarea de identidad visual** (paleta real, tipografía, logo y componentes base en `shared/ui/`). Conviene que el usuario charle antes con la dueña sobre los colores y el estilo.
4. **Feature 002 (gestión de catálogo):** spec → plan → tasks.

### Pendientes chicos
- [ ] GitHub: borrar las ramas remotas ya mergeadas (`feature/000-setup`, `docs/cierre-fase-0`). Recomendado: *Settings → General → "Automatically delete head branches"*.
- [ ] `backend/CLAUDE.md`: avisar que si se cambia `DB_PASSWORD` en el `.env`, Spring sigue usando el default `blest` de `application-dev.yml` y no conecta.
- [ ] `frontend/CLAUDE.md`: aclarar que la regla "no usar `@apply`" es para componentes; en los estilos base de `styles.css` (`body`) está permitido.
- Apuntes pendientes, para cuando se usen: signals en detalle, `@if`/`@for` y rutas lazy con guards.

### Para arrancar el entorno
- Abrir Docker Desktop y correr `docker compose up -d` (Postgres en el puerto 5433).
- Backend: `cd backend && ./mvnw spring-boot:run`. Admin de desarrollo: `admin@blest.local` / `admin-dev-123`.
- Frontend: `cd frontend && npm start` → http://localhost:4200/admin/login.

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

# Roadmap

Qué está hecho, qué sigue y qué falta. Las decisiones están en `MEMORY.md`, y el detalle de cada feature, en su carpeta.

Estados: ⬜ pendiente · 📝 en spec · 🔨 en desarrollo · ✅ terminado

## ▶️ Estado actual (2026-12-28)
- **En curso:** 009, mejoras de ventas. Es lo que falta para dar por completo el MVP.
- **Lo próximo:** crear `feature/009-mejoras-ventas` desde `develop` y escribir la spec, a partir de la sección "009" de abajo.
- **En `develop`:** todo lo marcado ✅ en la tabla. `develop` todavía no se pasó a `main`.
- **Tests:** 299 de backend y 401 de frontend, en verde.
- **Base local:** 15 prendas y algunas ventas de prueba. El usuario prefirió no limpiarlas. Las fotos de prueba son rectángulos rosas: no sirven para juzgar un diseño.

## Features
El número identifica a la feature, no marca el orden.

| # | Feature | Carpeta en `specs/` | Estado |
|---|---------|---------|--------|
| 000 | Fundaciones: repo, Docker, proyectos base y CI | — | ✅ PR #1 |
| 001 | Auth admin | `001-auth-admin/` | ✅ PR #4 |
| 002 | Gestión de catálogo: categorías, prendas, variantes y fotos | `002-gestion-catalogo/` | ✅ PR #8 |
| — | Identidad visual | `identidad-visual/` | ✅ PR #10 |
| 003 | Catálogo público con filtros | `003-catalogo-publico/` | ✅ PR #12 |
| 004 | Botón de WhatsApp con mensaje prearmado | `004-whatsapp/` | ✅ PR #15 |
| 005 | Registro de ventas | `005-ventas/` | ✅ PR #16 |
| 006 | Dashboard y alertas de stock bajo | `006-dashboard/` | ✅ PR #17 |
| — | Rediseño visual del catálogo y del panel | `rediseno-visual/` | ✅ PR #18 |
| **009** | **Mejoras de ventas: número, motivo de anulación, devoluciones y cambios** | se crea con la spec | ⬜ **sigue esta** |
| 008 | Portada editable desde el panel | se crea con la spec | ⬜ más adelante |
| 007 | Ganancia | se crea con la spec | ⬜ más adelante |
| — | Deploy | — | ⬜ último paso |

## 009: mejoras de ventas (para su spec)
Pedidas por el usuario el 2026-12-23. Lo que sigue son las ideas y la recomendación de Claude Code, **sin decidir**. Cuando exista la spec, esta sección se borra.

1. **Número de venta**, en la lista ("Venta 20, 2 prendas, anulada") y en el detalle.
   - Nunca se reutiliza: si se anula la 100, la próxima es la 101.
   - Conviene un número propio, consecutivo y sin saltos, y no el `id`: Postgres puede saltear varios `id` de golpe si se apaga mal.
   - El usuario lo quería para saber cuántas ventas hace la dueña. El número **no** sirve para eso, porque incluye las anuladas: para eso ya está el resumen de cada período, que no las cuenta.
   - **Para definir:** cómo se numeran las ventas que ya existen, y si el orden es el de carga (lo recomendado) o el de la fecha.
2. **Motivo de anulación**, opcional. Conviene que sean opciones para tocar y no un texto libre, que casi nadie completa desde el celular. Es lo menos urgente.
   - **Para definir:** qué opciones ("Error de carga", "Se arrepintió", "Otro"), si "Otro" deja escribir, y si el motivo se ve en la lista o solo en el detalle.
3. **Devoluciones y cambios de una parte de la venta** (por ejemplo, se lleva 4 prendas y devuelve o cambia una). Es lo más importante y lo más grande. Hoy hay que anular la venta entera y cargarla de nuevo con lo que se quedó, poniendo la fecha original.
   - La idea: registrar la devolución aparte (qué prendas, cuánta plata, si vuelven al stock) sin modificar la venta. Un cambio es una devolución más una venta nueva, relacionadas.
   - **Para preguntarle a la dueña:**
     - ¿Cada cuánto le pasa? Si son dos veces al año, puede alcanzar con lo de hoy.
     - ¿Devuelve la plata o solo cambia?
     - ¿Qué hace si hay diferencia de precio? ¿Y si la venta tenía un descuento?
     - ¿La prenda puede volver fallada? En ese caso no vuelve al stock.
     - ¿Se descuenta del mes de la venta o del mes de la devolución?
   - Cambia el total cobrado, "Más vendidas" y el inicio del panel (005 y 006). Va antes de la 007, que depende de esto.

## Más adelante
**008, portada editable:** la dueña sube la foto, escribe el título y elige a qué categoría lleva. Hoy son fijos (`frontend/src/app/features/catalogo/portada.ts`).

**007, ganancia:** precio de costo de cada prenda y ganancia por venta y por mes. Cada venta tiene que guardar el costo del momento, como ya hace con el precio. Las ventas anteriores no van a tener ese dato: decidir en su spec si se estiman o quedan afuera.

**Deploy:** es el último paso. Se hace con tiempo y explicando cada concepto, porque el usuario no tiene experiencia en despliegue y quiere aprender.
- Antes, resolver los pendientes de "Antes del deploy".
- Elegir el hosting (gratuito o VPS) y anotarlo en `MEMORY.md`.
- Producción: `SPRING_PROFILES_ACTIVE=prod`, un `application-prod.yml` sin valores de reserva y los secretos por variables de entorno.
- Pasar las fotos a almacenamiento en la nube, que entregue WebP o AVIF.
- Dominio y HTTPS.
- README de portfolio con capturas y demo.

**Backlog, sin orden:**
- Archivar prendas en vez de borrarlas (soft delete)
- Etiquetas "Nuevo ingreso" y "Oferta", precio promocional
- Exportar el stock y las ventas a CSV
- Preview linda al compartir el link de una prenda (Open Graph), y URLs con el nombre de la prenda (slug)
- PWA (instalar la app en el celular)
- Varios usuarios admin

## Pendientes
**Antes del deploy**
- [ ] Límite de intentos de login (bloqueo temporal tras varios fallos).
- [ ] Foto definitiva de la portada, vertical. La carga el usuario. Con ella, repetir el Lighthouse del inicio y mirar el diseño con fotos reales. **Para preguntarle a la dueña:** cuál va, y qué fotos puede usar en la web, porque algunas de su Instagram parecen ser de proveedores o de otras marcas.
- [ ] Probar en un Android de verdad: que la barra de abajo vuelva al cerrar el teclado y al girar el celular (`Teclado`), y el Atrás con una hoja abierta.

**Cuando se pueda**
- [ ] Probar en el iPhone "Buscar" desde el inicio: tiene que abrir el teclado, y lo que se escriba enseguida tiene que quedar en el buscador. El código cambió después de la prueba manual. Cómo abrir la app desde el celular: `specs/rediseno-visual/tasks.md`, "Guía de la prueba manual".
- [ ] Prettier está en el proyecto (`.prettierrc`) pero nadie lo corre, y marca archivos viejos. Decidir si se suma al CI o un script `npm run format`.
- [ ] Reemplazar `public/favicon.ico`, que es el de Angular (hoy es solo el respaldo del `favicon.svg`), cuando haya un logo definitivo.
- [ ] Los tests del backend escriben fotos en `backend/data/fotos`, la carpeta de desarrollo, y dejan 3 sueltas por corrida: usar una carpeta temporal.
- [ ] Tres tests del panel esperan 350 ms a una búsqueda que tarda 300, y pueden fallar con la compu o el CI cargados: `prendas/lista/lista.spec.ts` y dos en `ventas/nueva/nueva.spec.ts`. Usar `vi.waitFor`.
- [ ] El `toString` de `LoginRequest` (un record) incluye la contraseña. No se loguea, pero conviene taparla.
- [ ] El login no lee `errores` del 400: si el backend rechaza la validación, muestra un mensaje genérico. Hoy no pasa, porque el frontend valida antes.
- [ ] Apuntes, para cuando se usen: signals en detalle, `@if`/`@for` y rutas lazy con guards.

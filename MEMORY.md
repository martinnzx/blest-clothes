# MEMORY: registro de decisiones

Cada entrada lleva fecha, decisión y motivo. Las más nuevas van arriba. Una decisión se puede revertir con una entrada nueva que explique por qué.

---

## 2026-12-10: Flujo de ramas y auth

- **Ramas:** `main` = producción, `develop` = desarrollo, una rama `feature/<nnn-nombre>` por feature que sale de `develop` y vuelve por PR. Detalle en `specs/constitution.md`.
  *Motivo:* separar lo publicado de lo que está en desarrollo y practicar un flujo de trabajo profesional.
- **Repositorio en GitHub** desde el inicio.
  *Motivo:* portfolio, CI y PRs.
- **Auth:** el usuario admin se identifica con su **email**, y la sesión dura **8 horas**.
  *Motivo:* el email es más natural y único; con 8 horas alcanza para una jornada de trabajo.

## 2026-12-10: Planificación inicial

- **Alcance:** app de gestión de stock + catálogo público. **Sin pagos online ni carrito**: la compra se cierra por WhatsApp.
  *Motivo:* resolver el problema real (controlar el stock y mostrar qué hay disponible) sin la complejidad de un e-commerce.
- **Usuarios:** un único usuario ADMIN (la dueña). Las clientas navegan sin cuenta.
  *Motivo:* es lo que necesita el negocio hoy; los roles complican sin aportar.
- **MVP:** auth admin · gestión de catálogo (categorías, prendas, variantes talle+color, fotos) · catálogo público con filtros · botón de WhatsApp con mensaje prearmado · registro de ventas que descuenta stock · dashboard con alertas de stock bajo.
- **Stack:** Java 21 LTS + Spring Boot 4.x · Angular (última versión, standalone + signals) · PostgreSQL · Flyway · Spring Security + JWT · Tailwind CSS · Testcontainers.
  *Motivo:* es el stack que el usuario conoce y quiere reforzar para conseguir trabajo. Java 21 porque ya está instalada y es la LTS más usada en la industria.
- **Repositorio:** monorepo con `backend/` y `frontend/`.
  *Motivo:* un solo repo para el portfolio, las specs compartidas y un CI único.
- **Metodología:** SDD manual con Claude Code, con `specs/<nnn-nombre>/{spec.md, plan.md, tasks.md}` y este `MEMORY.md`.
  *Motivo:* es la convención que el usuario aprendió en el curso de MoureDev y coincide con la de GitHub Spec Kit.
- **Idioma del dominio:** español para tablas, columnas, entidades y DTOs (`Producto`, `Variante`, `Venta`). Los sufijos técnicos quedan en inglés (`ProductoService`, `VarianteRepository`). Sin tildes ni ñ en los identificadores.
  *Motivo:* le resulta más natural al usuario y lo acerca al lenguaje del negocio.
- **Imágenes:** detrás de la interfaz `ImageStorageService`. En desarrollo se guardan en disco local; el proveedor en la nube (ej. Cloudinary) se elige junto con el deploy.
  *Motivo:* no atarse a un proveedor antes de decidir el hosting.
- **Deploy:** se decide más adelante (Fase 6). Mientras tanto se trabaja local con Docker.

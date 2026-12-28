# Blest Clothes

Sistema de gestión de stock y catálogo online para **Blest Clothes**, un emprendimiento de ropa femenina que vende por Instagram, Facebook y WhatsApp.

- **Panel de administración:** gestión de prendas, talles, colores, fotos y stock, y registro de ventas.
- **Catálogo público:** las clientas ven qué hay disponible y consultan o compran directo por WhatsApp.

> 🚧 En desarrollo. Ver [`specs/roadmap.md`](specs/roadmap.md).

## Stack
Java 21 · Spring Boot 4 · Spring Security (JWT) · PostgreSQL · Flyway · Angular · Tailwind CSS · Docker · GitHub Actions

## Metodología
El proyecto se desarrolla con **Spec-Driven Development** asistido por IA: Claude Code planifica y revisa, y Antigravity implementa. El contexto común para los agentes está en [`AGENTS.md`](AGENTS.md).
- [`specs/constitution.md`](specs/constitution.md): principios y convenciones.
- `specs/<nnn-feature>/`: `spec.md` (qué), `plan.md` (cómo) y `tasks.md` (pasos), por cada feature.
- [`MEMORY.md`](MEMORY.md): decisiones técnicas vigentes. El registro completo está en [`specs/historial.md`](specs/historial.md).

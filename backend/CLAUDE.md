# Backend: Spring Boot

Reglas generales en `../specs/constitution.md`. Este archivo suma solo lo específico del backend.

## Comandos (desde `backend/`)
- Correr: `./mvnw spring-boot:run`. Necesita `docker compose up -d` en la raíz; el profile por defecto es `dev`.
- Tests: `./mvnw verify`. Testcontainers levanta su propio Postgres, así que Docker tiene que estar corriendo.
- Usar siempre `./mvnw`, nunca `mvn`.

## Configuración
- `application.yml`: lo común. `application-<profile>.yml`: lo de cada entorno.
- Secretos solo por variables de entorno (`${VAR}`), nunca escritos en los `.yml`.

## Base de datos
- El esquema se maneja solo con Flyway: `src/main/resources/db/migration/V<n>__descripcion.sql`.
- Nunca editar una migración que ya se aplicó: crear una nueva.
- `ddl-auto: validate`: Hibernate no crea tablas.

## Tests
- Los de integración importan `TestcontainersConfiguration` (`@Import(TestcontainersConfiguration.class)`), que levanta Postgres 18 real con `@ServiceConnection`.
- Nombres: los unitarios terminan en `Test` y los de integración en `IntegrationTest` (nunca en `IT`: no hay plugin failsafe, así que `./mvnw verify` no los correría).

# Backend: Spring Boot

Reglas generales en `../specs/constitution.md`. Este archivo suma solo lo específico del backend.

## Comandos (desde `backend/`)
- Correr: `./mvnw spring-boot:run`. Necesita `docker compose up -d` en la raíz. Activa el profile `dev` (configurado en el `spring-boot-maven-plugin` del `pom.xml`).
- Tests: `./mvnw verify`. Testcontainers levanta su propio Postgres, así que Docker tiene que estar corriendo.
- Usar siempre `./mvnw`, nunca `mvn`.
- En Windows, cortar `./mvnw spring-boot:run` desde una herramienta puede cerrar solo el lanzador y dejar el proceso `java` vivo en el puerto 8080 (con el código viejo). Si el backend "no cambia" o el puerto está ocupado: `Get-NetTCPConnection -LocalPort 8080` y cerrar ese proceso.
- La admin de desarrollo la crea `AdminInicialRunner` al arrancar. Sus datos están en el `AGENTS.md` de la raíz.

## Configuración
- `application.yml`: lo común. `application-<profile>.yml`: lo de cada entorno.
- **No hay profile por defecto:** `dev` lo activan solo `./mvnw spring-boot:run` y los tests (`src/test/resources/application.properties`). Un `.jar` arrancado sin `SPRING_PROFILES_ACTIVE` no arranca, a propósito.
- Secretos solo por variables de entorno (`${VAR}`), nunca escritos en los `.yml`.
- Si se cambia `DB_PASSWORD` en el `.env`, solo se entera Docker: Spring sigue usando el default `blest` de `application-dev.yml` y no conecta. Hay que pasarle la misma variable a Spring.

## Base de datos
- El esquema se maneja solo con Flyway: `src/main/resources/db/migration/V<n>__descripcion.sql`.
- Nunca editar una migración que ya se aplicó: crear una nueva.
- `ddl-auto: validate`: Hibernate no crea tablas.

## Tests
- Los de integración importan `TestcontainersConfiguration` (`@Import(TestcontainersConfiguration.class)`), que levanta Postgres 18 real con `@ServiceConnection`.
- Nombres: los unitarios terminan en `Test` y los de integración en `IntegrationTest` (nunca en `IT`: no hay plugin failsafe, así que `./mvnw verify` no los correría).

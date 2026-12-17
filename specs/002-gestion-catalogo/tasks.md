# Tasks 002: Gestión de catálogo

**Estado:** ✅ aprobado (2026-12-14) · **Plan:** [`plan.md`](plan.md) · Se hace **una tarea por vez**: se le pregunta al usuario qué conceptos nuevos de la tarea no conoce, se explican en el chat cuando él da el sí, se implementa, el usuario la revisa, se corren los tests y se tilda.

Leyenda: 🧪 lleva tests · 📱 se prueba en 360 px · 💡 trae un concepto nuevo para explicar en el chat

## Backend

- [x] **T01: Migraciones del catálogo.** 💡 `V2__crear_tablas_catalogo.sql`: la extensión `unaccent`, las 6 tablas con FK, índices, `CHECK` y los índices únicos sobre `lower(nombre)`. `V3__datos_iniciales_catalogo.sql`: las categorías, los talles en orden y los colores con su hex de la spec. 🧪 `MigracionesIntegrationTest`: se aplican V2 y V3, los datos iniciales existen, un stock negativo y un nombre repetido con otras mayúsculas los rechaza la base.
- [x] **T02: Errores compartidos.** `RecursoNoEncontradoException` → 404 y `ConflictoException` → 409, con el mensaje para mostrar. `DataIntegrityViolationException` → 409 genérico y multipart excedido → 413, todo en `GlobalExceptionHandler`. `PaginaResponse<T>` en `shared`. 🧪 Un test por handler (RN-8).
- [x] **T03: Categorías.** Entidad, repositorio, DTOs, `CategoriaService` y `CategoriaController`: listar con la cantidad de prendas, crear, renombrar y borrar (409 si está en uso o si el nombre se repite). 🧪 Unitario del service + integración del controller (CA-1 a CA-4).
- [x] **T04: Talles.** Lo mismo que las categorías, más `orden` y `PUT /talles/orden`. 🧪 (CA-5, CA-6).
- [x] **T05: Colores.** Lo mismo, con `hex` validado (`#RRGGBB`). 🧪 (CA-7, CA-8).
- [x] **T06: Entidades de la prenda.** `Prenda`, `Variante` y `FotoPrenda`, con relaciones LAZY, `cascade` y `orphanRemoval`, y los métodos ayudantes para mantener los dos lados sincronizados. `PrendaRepository` con el detalle por `@EntityGraph`. 🧪 Test del repositorio contra Postgres: guardar una prenda con variantes y fotos, y leer el detalle en una consulta.
- [x] **T07: Alta, detalle y edición de prendas.** DTOs, `PrendaService` (nace inactiva, fechas con `Clock`) y `PrendaController` (`POST`, `GET /{id}`, `PUT /{id}`). 🧪 Unitario + integración (CA-9 a CA-11, 400 con `errores`).
- [x] **T08: Variantes.** Agregar, cambiar el stock y quitar. 409 si el talle + color se repite o si se quita la última variante de una prenda activa. 🧪 (CA-12 a CA-14, CA-16, RN-1).
- [x] **T09: Almacenamiento y procesamiento de fotos.** 💡 `FotoStorage` y `FotoStorageLocal` (UUID, carpeta configurable), `ProcesadorImagen` (valida los bytes, revisa las dimensiones antes de decodificar, achica a 1600 px y 400 px y escribe JPEG con calidad), `FotosProperties` y su configuración en `application.yml`, `application-dev.yml`, `.env.example` y `.gitignore`. 🧪 `FotoStorageLocal` en una carpeta temporal; `ProcesadorImagen` con un JPEG, un PNG, un archivo que no es una imagen y una imagen gigante.
- [x] **T10: Endpoints de fotos y URL pública.** 💡 `FotoService` (subir con compensación, máximo 8, reordenar, borrar el archivo después del commit), `FotoController` (multipart) y `FotosWebConfig` (`/api/public/fotos/**` con cache de 1 año). Límites de multipart. 🧪 Integración con multipart real: subir, el límite de 8, un tipo inválido, 413, el orden, el borrado del archivo y la URL pública sin token (CA-17 a CA-22).
- [x] **T11: Activar, desactivar y borrar.** `PUT /prendas/{id}/activa` (409 con lo que falta) y `DELETE /prendas/{id}` (solo inactivas, borrado físico y archivos después del commit). No se puede quitar la última foto ni la última variante de una prenda activa. 🧪 (CA-23 a CA-27).
- [x] **T12: Listado con filtros.** 💡 `PrendaSpecs` (búsqueda con `unaccent`, categoría y activa) y el listado en 3 consultas (la página, el stock total y las portadas). Orden fijo, tamaño 20 y máximo 50. 🧪 Integración: "camperon" encuentra "Camperón", filtros combinados, paginación y tamaño máximo (CA-28 a CA-31).

## Frontend

- [x] **T13: Layout del panel y arreglo del panel.** 💡 `features/admin/layout/` con el header y la barra de abajo (Prendas · Listas · Salir), y las rutas hijas dentro del layout. `AdminApi` y el estado de error del panel. 🧪 📱 (CA-32).
- [x] **T14: Pantallas de listas.** `listas-api.ts` y las pantallas de Categorías, Talles (reordenar con flechas) y Colores (`<input type="color">`). Confirmación antes de borrar y mensajes de los 409. 🧪 📱 (CA-1 a CA-8).
- [x] **T15: Listado de prendas.** 💡 `prendas-api.ts` y `prendas/lista/`: tarjetas, buscador con debounce, filtros, "Ver más" y los estados cargando, error y vacío. 🧪 📱 (CA-28 a CA-31).
- [x] **T16: Edición de prendas, datos.** `prendas/editar/`: un solo componente para crear y editar según la ruta, formulario reactivo con `inputmode="numeric"` en el precio y errores del backend en cada campo. 🧪 📱 (CA-9 a CA-11).
- [x] **T17: Variantes en la pantalla.** `editar/variantes/`: las filas con el stock editable, quitar con confirmación y el selector de talle y color con "Agregar nuevo". 🧪 📱 (CA-12 a CA-16).
- [x] **T18: Fotos en la pantalla.** `editar/fotos/`: `accept="image/*"`, `achicar-imagen.ts` (canvas a JPEG de 1600 px), "Subiendo…", reordenar con flechas, borrar y el límite de 8. 🧪 📱 (CA-17 a CA-21).
- [x] **T19: Activar y borrar en la pantalla.** El interruptor Activa con el mensaje de lo que falta, y el botón Borrar solo si la prenda está inactiva, con confirmación. 🧪 📱 (CA-23 a CA-27).

## Cierre

- [x] **T20: Prueba manual completa (DoD).** En 360 px con DevTools: crear una prenda, agregar talles, colores y variantes, subir fotos (también una grande), reordenar, activar, buscar, desactivar y borrar. Se anota el resultado acá.
  - **Primera prueba (2026-12-17):** el flujo completo anda. Hallazgo: al cargar variantes y fotos no se entendía si se habían guardado, porque se guardan al instante, y el botón "Guardar cambios" parecía ser para todo. **Corregido:** un aviso de confirmación tras cada acción ("Variante agregada", "Stock guardado", "Foto subida", "Orden guardado"…, con `shared/ui/aviso.ts`), el texto "Cada cambio se guarda al instante." en Variantes y Fotos, y el botón de los datos pasa a decir "Guardar datos". Pedido del usuario en la misma prueba: un botón "← Volver a Prendas" al final de la pantalla de la prenda, al alcance del pulgar, para no tener que subir hasta la flecha de arriba. Repetida la prueba de esas partes: OK (2026-12-17).
- [ ] **T21: Revisión y documentación.** `/code-review` y resolver los hallazgos. Revisar que `MEMORY.md`, el roadmap y los `CLAUDE.md` estén al día. PR a `develop` con el CI en verde.

# Plan 002: Gestión de catálogo

**Estado:** ✅ aprobado (2026-12-14) · **Spec:** [`spec.md`](spec.md) · **Rama:** `feature/002-gestion-catalogo`

## Resumen en criollo
La dueña entra al panel y tiene una barra abajo con **Prendas · Listas · Salir**.
- En **Prendas** ve tarjetas, busca, filtra y entra a una prenda. Adentro edita los datos, agrega variantes (talle + color + stock), sube fotos desde la cámara y la activa.
- En **Listas** administra categorías, talles y colores.

Cada acción se guarda en el momento, así que si se corta la conexión en el celular no se pierde todo un formulario. El backend vive en el paquete nuevo `com.blest.catalogo` y todas sus rutas están bajo `/api/admin/**`, que ya está protegido por la 001. Las fotos se sirven públicas en `/api/public/fotos/**`.

```
Celular de la dueña                         Backend (com.blest.catalogo)
───────────────────                         ─────────────────────────────────────
/admin/prendas ──── GET ?q&categoriaId&activa&page ─▶ PrendaService → PaginaResponse
/admin/prendas/7 ── GET /prendas/7 ─────────────────▶ datos + variantes + fotos
  agregar variante ─ POST /prendas/7/variantes ──────▶ valida talle+color únicos
  subir foto ── (achica en el navegador) multipart ──▶ FotoService → ProcesadorImagen
                                                       → FotoStorage (disco) → fila en la base
<img src="/api/public/fotos/<uuid>-min.jpg"> ◀─────── resource handler, cache de 1 año
```

## Decisiones técnicas (las propongo yo; se aprueban con este plan)
| Tema | Decisión | Por qué |
|---|---|---|
| Cómo se guardan las variantes | Una acción por variante (agregar, cambiar el stock, quitar), cada una con su endpoint. **No** un formulario gigante con `FormArray` que se guarda todo junto | En el celular, guardar cada cambio al instante evita perder trabajo. Los errores (un duplicado, un stock inválido) aparecen en la fila que corresponde. La API queda más simple. El `FormArray` del apunte 19 queda para cuando haga falta de verdad. |
| Paginación | `Page` de Spring Data, convertido a un record propio `PaginaResponse<T>`. Tamaño 20, máximo 50. **Orden fijo** (última modificación primero), sin `sort` en la URL | Así no hace falta la lista blanca de campos ni exponer la clase interna de Spring (apunte 16). El total sirve para mostrar "34 prendas". |
| Filtros combinables del listado | **Specifications** de Spring Data (`JpaSpecificationExecutor`) | Arma el `WHERE` solo con los filtros que llegaron. La alternativa, un `@Query` con `:x is null or …`, se vuelve frágil y difícil de leer con 3 filtros. |
| Búsqueda sin tildes | Extensión `unaccent` de Postgres, creada en la migración. Se compara `unaccent(lower(nombre)) LIKE unaccent(lower('%texto%'))` | Viene con Postgres (es una extensión "trusted", no necesita superusuario). Con un catálogo chico no hace falta índice. |
| Listado sin N+1 | 1 consulta para la página de prendas (con `JOIN FETCH` de la categoría) + 1 para el stock total de esas prendas (`SUM … GROUP BY`) + 1 para sus portadas | Son siempre 3 consultas, sin importar cuántas prendas haya (apuntes 14 y 16). |
| Fotos: formato | El navegador achica la foto a 1600 px y la manda en JPEG (canvas). El backend **no confía**: valida los bytes con `ImageIO`, revisa las dimensiones antes de decodificar, la vuelve a achicar si hace falta y guarda 2 JPEG (calidad ~0,8): `<uuid>.jpg` (1600 px) y `<uuid>-min.jpg` (400 px) | No suma dependencias. El navegador convierte HEIC o WebP de la galería a JPEG, así que el backend acepta JPEG y PNG. Una foto de 4 MB del celular viaja en unos 300 KB. |
| Progreso de subida | Un indicador de "Subiendo…", sin porcentaje | Alcanza para el CA-17 y no hace falta `withXhr()`. |
| Dónde se guardan las fotos | `FotoStorage` → `FotoStorageLocal` en la carpeta `blest.fotos.carpeta` (`./data/fotos` en dev, en `.gitignore`). Se sirven con un resource handler en `/api/public/fotos/**` y `Cache-Control` de 1 año | Es lo del apunte 18. El nombre es un UUID, así que nunca cambia y se puede cachear para siempre. |
| Borrar archivos | Después del commit (`TransactionSynchronization.afterCommit`). Al subir, primero el archivo y después la fila; si la fila falla, se borra el archivo | Ante una falla queda, como mucho, un archivo huérfano. Nunca una imagen rota (apunte 18). |
| Límite de subida | `max-file-size: 10MB`, `max-request-size: 11MB` | El navegador ya la achica, y esto cubre un celular viejo que no pueda. El exceso → 413 `ProblemDetail`. |
| Nombres únicos sin importar mayúsculas | Índice único sobre `lower(nombre)`, más un chequeo en el service para dar un mensaje lindo | El service da el mensaje y la base es la última línea (apunte 20). |
| Errores | Excepciones propias: `RecursoNoEncontradoException` → 404 y `ConflictoException` → 409, con un mensaje para mostrar. `DataIntegrityViolationException` → 409 genérico | Cumple la RN-8 y cierra el pendiente del roadmap. |
| Fechas | `creado_en` y `actualizado_en` se ponen en el service con el `Clock` que ya existe (`shared/config/ClockConfig`) | Los tests pueden comprobar las fechas (decisión de la 001). |
| Precio y stock en Java | `int` | Son pesos enteros y unidades. Un `int` llega hasta 2.147 millones. |

## Backend

### Base de datos
`V2__crear_tablas_catalogo.sql`:
```sql
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE categoria (id BIGSERIAL PRIMARY KEY, nombre VARCHAR(50) NOT NULL);
CREATE UNIQUE INDEX ux_categoria_nombre ON categoria (lower(nombre));

CREATE TABLE talle (id BIGSERIAL PRIMARY KEY, nombre VARCHAR(20) NOT NULL, orden INT NOT NULL);
CREATE UNIQUE INDEX ux_talle_nombre ON talle (lower(nombre));

CREATE TABLE color (id BIGSERIAL PRIMARY KEY, nombre VARCHAR(30) NOT NULL,
                    hex CHAR(7) NOT NULL CHECK (hex ~ '^#[0-9A-Fa-f]{6}$'));
CREATE UNIQUE INDEX ux_color_nombre ON color (lower(nombre));

CREATE TABLE prenda (
    id             BIGSERIAL    PRIMARY KEY,
    nombre         VARCHAR(100) NOT NULL,
    descripcion    VARCHAR(2000),
    precio         INT          NOT NULL CHECK (precio > 0),
    categoria_id   BIGINT       NOT NULL REFERENCES categoria (id),
    activa         BOOLEAN      NOT NULL DEFAULT false,
    creado_en      TIMESTAMPTZ  NOT NULL,
    actualizado_en TIMESTAMPTZ  NOT NULL
);
CREATE INDEX ix_prenda_categoria ON prenda (categoria_id);

CREATE TABLE variante (
    id        BIGSERIAL PRIMARY KEY,
    prenda_id BIGINT NOT NULL REFERENCES prenda (id) ON DELETE CASCADE,
    talle_id  BIGINT NOT NULL REFERENCES talle (id),
    color_id  BIGINT NOT NULL REFERENCES color (id),
    stock     INT    NOT NULL CHECK (stock >= 0),
    CONSTRAINT ux_variante UNIQUE (prenda_id, talle_id, color_id)   -- también sirve de índice por prenda_id
);
CREATE INDEX ix_variante_talle ON variante (talle_id);
CREATE INDEX ix_variante_color ON variante (color_id);

CREATE TABLE foto_prenda (
    id        BIGSERIAL   PRIMARY KEY,
    prenda_id BIGINT      NOT NULL REFERENCES prenda (id) ON DELETE CASCADE,
    clave     VARCHAR(64) NOT NULL UNIQUE,
    orden     INT         NOT NULL
);
CREATE INDEX ix_foto_prenda ON foto_prenda (prenda_id, orden);
```
- `V3__datos_iniciales_catalogo.sql`: las categorías, los talles (con su orden) y los colores (con su hex) de la spec.
- La columna se llama `activa`, en femenino porque es la prenda.

### Piezas (`com.blest.catalogo`)
| Capa | Piezas |
|---|---|
| `domain` | `Categoria`, `Talle`, `Color`, `Prenda` (con `@OneToMany(mappedBy, cascade = ALL, orphanRemoval = true)` a variantes y fotos, y métodos ayudantes `agregarVariante`, `quitarVariante`, `agregarFoto`…), `Variante`, `FotoPrenda`. Todo `LAZY`. |
| `repository` | `CategoriaRepository`, `TalleRepository`, `ColorRepository` (con `existsByNombreIgnoreCase` y conteos de uso), `PrendaRepository` (+ `JpaSpecificationExecutor`, consulta de detalle con `@EntityGraph`, `SUM` de stock por ids), `FotoPrendaRepository` (portadas por ids). `PrendaSpecs` arma los filtros. |
| `dto` | Records `*Request` (con Bean Validation) y `*Response`. `PaginaResponse<T>` va en `shared`. |
| `service` | `CategoriaService`, `TalleService`, `ColorService`, `PrendaService` (datos, activar, listado, variantes), `FotoService` (subir, ordenar, borrar). Arman los DTOs adentro de la transacción. |
| `foto` | `FotoStorage` (interfaz: `guardar`, `borrar`), `FotoStorageLocal`, `ProcesadorImagen` (valida, achica y genera la miniatura), `FotosProperties` (`blest.fotos.carpeta`), `FotosWebConfig` (resource handler). |
| `controller` | `CategoriaController`, `TalleController`, `ColorController`, `PrendaController`, `FotoController`. |
| `shared` | `RecursoNoEncontradoException`, `ConflictoException`, handlers nuevos en `GlobalExceptionHandler` (404, 409, `DataIntegrityViolationException`, 413), `PaginaResponse`. |

### Endpoints (todos bajo `/api/admin`, salvo las fotos públicas)
| Método y ruta | Qué hace | CA |
|---|---|---|
| `GET/POST /categorias`, `PUT/DELETE /categorias/{id}` | Lista (con la cantidad de prendas), crea, renombra y borra (409 si está en uso) | 1-4 |
| `GET/POST /talles`, `PUT/DELETE /talles/{id}`, `PUT /talles/orden` (lista de ids) | Igual que las categorías, más el reordenamiento | 5-6 |
| `GET/POST /colores`, `PUT/DELETE /colores/{id}` | Con `hex` validado | 7-8 |
| `GET /prendas?q&categoriaId&activa&page` | Página de tarjetas: portada, nombre, categoría, precio, activa y stock total | 28-31 |
| `POST /prendas` → 201, `GET/PUT/DELETE /prendas/{id}` | Alta (nace inactiva), detalle, edición y borrado físico con sus archivos. Borrar una prenda activa → 409 | 9-11, 27 |
| `PUT /prendas/{id}/activa` `{activa}` | 409 con lo que falta si no tiene foto o variante | 23-26 |
| `POST /prendas/{id}/variantes`, `PUT/DELETE /prendas/{id}/variantes/{vid}` | 409 si el talle + color se repite, o si se quita la última variante de una prenda activa | 12-16, 25 |
| `POST /prendas/{id}/fotos` (multipart `archivo`), `PUT /prendas/{id}/fotos/orden`, `DELETE /prendas/{id}/fotos/{fid}` | Límite de 8, validación de la imagen, orden y portada | 17-22, 25 |
| `GET /api/public/fotos/{clave}` | El archivo, con cache de 1 año | 22 |

### Configuración
- `application.yml`:
  - `spring.servlet.multipart.max-file-size: 10MB` y `max-request-size: 11MB`;
  - `spring.data.web.pageable.max-page-size: 50`;
  - `blest.fotos.carpeta: ${FOTOS_CARPETA}`.
- `application-dev.yml`: `FOTOS_CARPETA` con el valor por defecto `./data/fotos`.
- `.env.example`: se suma `FOTOS_CARPETA`.
- `.gitignore`: se suma `backend/data/`.
- Tests: una carpeta temporal.

## Frontend
| Pieza | Qué hace |
|---|---|
| `features/admin/layout/` | Envuelve el panel: header y **barra de navegación abajo** (Prendas · Listas · Salir), al alcance del pulgar. |
| `features/admin/panel/` | Pasa a ser el inicio ("Hola, {email}" y accesos). Ahora pide los datos con `AdminApi` (`features/admin/admin-api.ts`) y muestra un error si el backend falla (CA-32). |
| `features/admin/prendas/prendas-api.ts` | `@Service()` con todas las URLs de prendas, variantes y fotos. |
| `features/admin/prendas/lista/` | Tarjetas, buscador (espera 300 ms después de la última tecla), filtros, "Ver más" y los estados cargando, error y vacío. |
| `features/admin/prendas/editar/` | Un solo componente para crear (`/admin/prendas/nueva`) y editar (`/admin/prendas/:id`). Tiene tres secciones: Datos (formulario reactivo), Variantes y Fotos. También el interruptor Activa y el botón Borrar, que aparece solo si la prenda está inactiva. |
| `features/admin/prendas/editar/variantes/` | Las filas de variantes con su stock editable, y el selector de talle y color con "Agregar nuevo" (CA-15). |
| `features/admin/prendas/editar/fotos/` | `<input type="file" accept="image/*">`, achicado con canvas (`achicar-imagen.ts`), subida, flechas para reordenar y borrar. |
| `features/admin/listas/` | Pantallas de Categorías, Talles y Colores, con `listas-api.ts`. Talles se reordena con flechas y Colores tiene un selector de color nativo (`<input type="color">`). |
| `app.routes.ts` | Hijas de `admin` dentro del layout: `''`, `prendas`, `prendas/nueva`, `prendas/:id`, `listas/categorias`, `listas/talles` y `listas/colores`. Todas lazy. |

Los errores 400 y 409 del backend se muestran en el campo o la fila que corresponde (apunte 20). Para reordenar se usan flechas ↑ ↓ en vez de arrastrar: arrastrar en el celular es incómodo y necesita una librería.

## Tests
**Backend**
- **Unitarios con Mockito:**
  - `PrendaService`: nace inactiva, reglas de activación, la última foto o variante de una prenda activa, el duplicado de talle + color, y borrar una prenda activa → `ConflictoException`.
  - `CategoriaService`, `TalleService` y `ColorService`: nombre duplicado y borrado de algo en uso.
  - `FotoService`: el máximo de 8, el orden después de borrar y la compensación si falla la fila.
  - `ProcesadorImagen`: un JPEG o PNG válido sale con las dos medidas; un archivo que no es una imagen y una imagen gigante se rechazan.
- **Integración con MockMvc y Testcontainers:**
  - el CRUD de cada lista, con sus 409;
  - las prendas: alta, detalle, edición, activar, borrar una activa (409) y borrar una inactiva (204, y desaparecen los archivos);
  - las variantes;
  - las fotos: multipart real, URL pública sin token, borrado del archivo;
  - el listado: búsqueda sin tildes, filtros combinados, paginación y el tamaño máximo;
  - `/api/admin/**` sin token → 401;
  - `MigracionesIntegrationTest` incluye V2 y V3 (los datos iniciales existen).
- **`FotoStorageLocal`:** guarda y borra en una carpeta temporal.

**Frontend**
- `prendas-api` y `listas-api`: las URLs y los parámetros.
- La lista de prendas: búsqueda con espera, filtros y "Ver más".
- La edición de prendas: modo crear o editar según la ruta, errores del backend en los campos y el interruptor Activa.
- Las variantes: el mensaje de duplicado. Las fotos: el límite de 8 en la interfaz.
- El panel: el mensaje de error (CA-32).

**Manual (DoD):** el flujo completo en 360 px con DevTools:
- crear una prenda;
- agregar talles, colores y variantes;
- subir fotos (también una foto grande);
- reordenar;
- activar;
- buscar;
- desactivar;
- borrar.

## Conceptos nuevos que no cubren los apuntes 14 a 20
**Decisión del usuario (2026-12-14, precisada el 2026-12-17):** se explican en el chat antes de implementar cada tarea. Primero se le pregunta al usuario cuáles no conoce, y se explican cuando él da el sí. El subagente `profesor` se usa solo si el concepto lo requiere o si el usuario lo pide.

1. **Specifications de Spring Data** (filtros dinámicos con la Criteria API).
2. **Extensiones de Postgres** (`unaccent`) e índices sobre expresiones (`lower(nombre)`).
3. **Procesar imágenes en Java** (`ImageIO` y `Graphics2D`: leer, achicar y escribir JPEG con calidad).
4. **`TransactionSynchronization.afterCommit`** (el apunte 18 lo nombra al pasar).
5. **Debounce con RxJS** para el buscador (`debounceTime` y `switchMap`).
6. **Layout con rutas hijas** en Angular (un componente padre con `<router-outlet>`).

## CA → dónde se cumple
| CA | Dónde | Test |
|---|---|---|
| 1-4 categorías | `CategoriaService`/`Controller`, pantalla Categorías | unitario + integración, manual |
| 5-8 talles y colores | `TalleService`, `ColorService`, pantallas de listas | unitario + integración, manual |
| 9-11 alta y edición | `PrendaService`, `editar/` | integración, test del componente |
| 12-16 variantes y stock | `PrendaService`, `variantes/` | unitario + integración, test del componente |
| 17-22 fotos | `FotoService`, `ProcesadorImagen`, `FotoStorageLocal`, `fotos/` | unitario + integración (multipart), manual |
| 23-26 activar y desactivar | `PrendaService.cambiarActiva` | unitario + integración |
| 27 borrar | `PrendaService.borrar` + archivos después del commit | integración |
| 28-31 listado | `PrendaSpecs`, las 3 consultas, `lista/` | integración (filtros, `unaccent`, paginación), test del componente |
| 32 panel | `AdminApi` + estado de error | test del componente |

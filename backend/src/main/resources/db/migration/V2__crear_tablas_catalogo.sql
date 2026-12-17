-- Feature 002: tablas del catálogo (categorías, talles, colores, prendas, variantes y fotos).

-- unaccent() saca las tildes: la usa la búsqueda del listado para que "camperon" encuentre "Camperón".
-- Es una extensión "trusted", así que la puede crear el dueño de la base sin ser superusuario.
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Las 3 listas que administra la dueña. Los nombres son únicos sin importar mayúsculas:
-- el índice único va sobre lower(nombre) ("Remeras" y "remeras" chocan), pero en la columna
-- queda guardado lo que escribió ella. Con una expresión no se puede usar UNIQUE: tiene que ser un índice.
CREATE TABLE categoria (
    id     BIGSERIAL   PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL
);
CREATE UNIQUE INDEX ux_categoria_nombre ON categoria (lower(nombre));

CREATE TABLE talle (
    id     BIGSERIAL   PRIMARY KEY,
    nombre VARCHAR(20) NOT NULL,
    orden  INT         NOT NULL                     -- para mostrar S < M < L
);
CREATE UNIQUE INDEX ux_talle_nombre ON talle (lower(nombre));

CREATE TABLE color (
    id     BIGSERIAL   PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL,
    hex    CHAR(7)     NOT NULL CHECK (hex ~ '^#[0-9A-Fa-f]{6}$')   -- la muestra, ej. #000000
);
CREATE UNIQUE INDEX ux_color_nombre ON color (lower(nombre));

-- Lo que se vende. Nace inactiva; para activarla hace falta 1 foto y 1 variante (lo controla el service).
CREATE TABLE prenda (
    id             BIGSERIAL     PRIMARY KEY,
    nombre         VARCHAR(100)  NOT NULL,          -- se puede repetir
    descripcion    VARCHAR(2000),
    precio         INT           NOT NULL CHECK (precio > 0),          -- pesos enteros, sin centavos
    categoria_id   BIGINT        NOT NULL REFERENCES categoria (id),   -- sin cascade: una categoría en uso no se borra
    activa         BOOLEAN       NOT NULL DEFAULT false,
    creado_en      TIMESTAMPTZ   NOT NULL,          -- los pone el service con el Clock, por eso sin DEFAULT
    actualizado_en TIMESTAMPTZ   NOT NULL
);
CREATE INDEX ix_prenda_categoria ON prenda (categoria_id);

-- Una combinación talle + color de una prenda, con su stock.
CREATE TABLE variante (
    id        BIGSERIAL PRIMARY KEY,
    prenda_id BIGINT    NOT NULL REFERENCES prenda (id) ON DELETE CASCADE,  -- se borra con su prenda
    talle_id  BIGINT    NOT NULL REFERENCES talle (id),
    color_id  BIGINT    NOT NULL REFERENCES color (id),
    stock     INT       NOT NULL CHECK (stock >= 0),
    CONSTRAINT ux_variante UNIQUE (prenda_id, talle_id, color_id)  -- también sirve de índice por prenda_id
);
-- Postgres no indexa solo las claves foráneas: estos índices hacen rápido el "¿este talle/color está en uso?"
CREATE INDEX ix_variante_talle ON variante (talle_id);
CREATE INDEX ix_variante_color ON variante (color_id);

-- Las fotos de una prenda (hasta 8, lo controla el service). La de orden más bajo es la portada.
CREATE TABLE foto_prenda (
    id        BIGSERIAL   PRIMARY KEY,
    prenda_id BIGINT      NOT NULL REFERENCES prenda (id) ON DELETE CASCADE,
    clave     VARCHAR(64) NOT NULL UNIQUE,          -- el UUID del archivo en FotoStorage
    orden     INT         NOT NULL
);
CREATE INDEX ix_foto_prenda ON foto_prenda (prenda_id, orden);

-- Feature 001: cuenta de la dueña (única admin del sistema).
-- La fila NO se inserta acá: la crea AdminInicialRunner al arrancar, desde variables de entorno,
-- para que ni la contraseña ni su hash queden en el repo.
CREATE TABLE usuario_admin (
    id            BIGSERIAL    PRIMARY KEY,
    email         VARCHAR(254) NOT NULL UNIQUE,     -- 254 = largo máximo de un email
    password_hash VARCHAR(100) NOT NULL,            -- hash BCrypt (60 caracteres), nunca la contraseña
    creado_en     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

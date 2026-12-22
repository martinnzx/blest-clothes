-- Feature 005: tablas de ventas (cabecera y detalle).

CREATE TABLE venta (
    id         BIGSERIAL   PRIMARY KEY,
    clave      UUID        NOT NULL UNIQUE,               -- idempotencia (CA-8)
    fecha      DATE        NOT NULL,                      -- el día de la venta, lo elige la dueña
    creado_en  TIMESTAMPTZ NOT NULL,                      -- cuándo se cargó
    subtotal   BIGINT      NOT NULL CHECK (subtotal > 0),
    total      BIGINT      NOT NULL CHECK (total > 0),    -- lo cobrado
    medio_pago VARCHAR(20) CHECK (medio_pago IN ('EFECTIVO', 'TRANSFERENCIA')),
    anulada_en TIMESTAMPTZ                                -- null = registrada
);
CREATE INDEX ix_venta_fecha ON venta (fecha DESC, id DESC);

CREATE TABLE detalle_venta (
    id              BIGSERIAL    PRIMARY KEY,
    venta_id        BIGINT       NOT NULL REFERENCES venta (id),
    variante_id     BIGINT       NOT NULL REFERENCES variante (id),  -- sin cascada: lo vendido no se borra
    prenda_nombre   VARCHAR(100) NOT NULL,
    talle_nombre    VARCHAR(20)  NOT NULL,
    color_nombre    VARCHAR(30)  NOT NULL,
    precio_unitario INT          NOT NULL CHECK (precio_unitario > 0),
    cantidad        INT          NOT NULL CHECK (cantidad > 0),
    CONSTRAINT ux_detalle_venta UNIQUE (venta_id, variante_id)
);
CREATE INDEX ix_detalle_venta_variante ON detalle_venta (variante_id);

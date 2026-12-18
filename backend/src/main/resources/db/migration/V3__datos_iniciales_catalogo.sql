-- Feature 002: datos iniciales del catálogo (spec, sección "Datos iniciales").
-- Después la dueña los puede editar desde el panel.

INSERT INTO categoria (nombre) VALUES
    ('Tops'),
    ('Pantalones'),
    ('Jeans'),
    ('Shorts'),
    ('Minis'),
    ('Vestidos'),
    ('Buzos y camperas'),
    ('Bodys');

INSERT INTO talle (nombre, orden) VALUES
    ('S',      1),
    ('M',      2),
    ('L',      3),
    ('XL',     4),
    ('Único',  5),
    ('36',     6),
    ('38',     7),
    ('40',     8),
    ('42',     9),
    ('44',    10),
    ('46',    11);

INSERT INTO color (nombre, hex) VALUES
    ('Negro',  '#000000'),
    ('Blanco', '#FFFFFF'),
    ('Gris',   '#8C8C8C'),
    ('Beige',  '#D8C3A5'),
    ('Marrón', '#6F4E37'),
    ('Azul',   '#1F4E9A'),
    ('Verde',  '#2E7D32'),
    ('Rojo',   '#C62828'),
    ('Bordó',  '#6D1A2B'),
    ('Rosa',   '#F4A6C0'),
    ('Lila',   '#C8A2C8'),
    ('Uva',    '#5B2A5E');

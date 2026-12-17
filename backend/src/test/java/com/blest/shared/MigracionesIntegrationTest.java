package com.blest.shared;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;

/**
 * Comprueba que Flyway aplica las migraciones contra un Postgres real (Testcontainers).
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
class MigracionesIntegrationTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void flywayAplicaLaV1() {
        // flyway_schema_history es la "libreta" donde Flyway anota qué migraciones ya corrió
        List<String> versiones = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = true", String.class);

        assertThat(versiones).contains("1");
    }

    @Test
    void laTablaUsuarioAdminTieneLasColumnasEsperadas() {
        List<String> columnas = jdbc.queryForList("""
                SELECT column_name FROM information_schema.columns
                WHERE table_name = 'usuario_admin'
                """, String.class);

        assertThat(columnas).containsExactlyInAnyOrder("id", "email", "password_hash", "creado_en");
    }

    // --- Feature 002: catálogo (V2 y V3) ---

    @Test
    void flywayAplicaLasMigracionesDelCatalogo() {
        List<String> versiones = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = true", String.class);

        assertThat(versiones).contains("2", "3");
    }

    @Test
    void cargaLasCategoriasIniciales() {
        List<String> categorias = jdbc.queryForList("SELECT nombre FROM categoria", String.class);

        assertThat(categorias).containsExactlyInAnyOrder(
                "Tops", "Pantalones", "Jeans", "Shorts", "Minis", "Vestidos", "Buzos y camperas", "Bodys");
    }

    @Test
    void cargaLosTallesInicialesEnOrden() {
        List<String> talles = jdbc.queryForList("SELECT nombre FROM talle ORDER BY orden", String.class);

        assertThat(talles).containsExactly("S", "M", "L", "XL", "Único", "36", "38", "40", "42", "44", "46");
    }

    @Test
    void cargaLosColoresInicialesConSuMuestra() {
        List<String> colores = jdbc.queryForList("SELECT nombre FROM color", String.class);
        String negro = jdbc.queryForObject("SELECT hex FROM color WHERE nombre = 'Negro'", String.class);

        assertThat(colores).containsExactlyInAnyOrder(
                "Negro", "Blanco", "Gris", "Beige", "Marrón", "Azul",
                "Verde", "Rojo", "Bordó", "Rosa", "Lila", "Uva");
        assertThat(negro).isEqualTo("#000000");
    }

    @Test
    void laExtensionUnaccentSacaLasTildes() {
        String sinTildes = jdbc.queryForObject("SELECT unaccent('Camperón')", String.class);

        assertThat(sinTildes).isEqualTo("Camperon");
    }

    // @Transactional: cada test corre en una transacción que se deshace al final,
    // así lo que inserta no queda en la base para los demás tests.

    @Test
    @Transactional
    void laBaseRechazaUnNombreRepetidoConOtrasMayusculas() {
        // "Tops" ya existe por la V3
        assertThatThrownBy(() -> jdbc.update("INSERT INTO categoria (nombre) VALUES ('TOPS')"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @Transactional
    void laBaseRechazaUnStockNegativo() {
        Long prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);

        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = 'S'), (SELECT id FROM color WHERE nombre = 'Negro'), -1)
                """, prendaId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}

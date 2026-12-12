package com.blest.shared;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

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
}

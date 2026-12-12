package com.blest.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.blest.TestcontainersConfiguration;
import com.blest.auth.repository.UsuarioAdminRepository;

/**
 * Con la app entera y un Postgres real: al arrancar (profile dev) se crea la admin de prueba,
 * y volver a correr el runner no la duplica.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class AdminInicialRunnerIntegrationTest {

    @Autowired
    private UsuarioAdminRepository repository;

    @Autowired
    private AdminInicialRunner runner;

    @Test
    void alArrancarSeCreaLaAdminYNoSeDuplica() {
        // Spring ya ejecutó el runner al levantar la app para el test
        assertThat(repository.count()).isEqualTo(1);
        var admin = repository.findByEmail("admin@blest.local").orElseThrow();
        assertThat(admin.getPasswordHash()).startsWith("$2");

        runner.run(null); // simula un segundo arranque

        assertThat(repository.count()).isEqualTo(1);
    }
}

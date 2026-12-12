package com.blest.auth.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;

import com.blest.TestcontainersConfiguration;
import com.blest.auth.domain.UsuarioAdmin;

/**
 * @DataJpaTest levanta solo la parte de base de datos (JPA, Flyway, repositorios), no toda la app.
 * Cada test corre en una transacción que se deshace al final, así no se ensucian entre sí.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE) // usar el Postgres real, no una base en memoria
@Import(TestcontainersConfiguration.class)
class UsuarioAdminRepositoryIntegrationTest {

    @Autowired
    private UsuarioAdminRepository repository;

    @Test
    void guardaYEncuentraPorEmail() {
        repository.save(new UsuarioAdmin("duena@blest.com", "$2a$10$hashDePrueba"));

        var encontrada = repository.findByEmail("duena@blest.com");

        assertThat(encontrada).isPresent();
        assertThat(encontrada.get().getId()).isNotNull();          // lo generó Postgres
        assertThat(encontrada.get().getCreadoEn()).isNotNull();
    }

    @Test
    void elEmailSeGuardaEnMinusculas() {
        repository.save(new UsuarioAdmin("  Duena@Blest.COM ", "$2a$10$hashDePrueba"));

        assertThat(repository.findByEmail("duena@blest.com")).isPresent();
    }

    @Test
    void devuelveVacioSiElEmailNoExiste() {
        assertThat(repository.findByEmail("nadie@blest.com")).isEmpty();
    }

    @Test
    void laBaseRechazaUnEmailRepetido() {
        repository.saveAndFlush(new UsuarioAdmin("duena@blest.com", "$2a$10$hash1"));

        // el UNIQUE de la migración V1 no deja guardar dos cuentas con el mismo email
        assertThatThrownBy(() -> repository.saveAndFlush(new UsuarioAdmin("duena@blest.com", "$2a$10$hash2")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}

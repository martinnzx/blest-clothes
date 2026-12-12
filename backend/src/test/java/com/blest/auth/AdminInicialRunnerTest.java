package com.blest.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.blest.auth.config.AdminProperties;
import com.blest.auth.domain.UsuarioAdmin;
import com.blest.auth.repository.UsuarioAdminRepository;

/**
 * Test unitario: el repositorio es un "doble" de Mockito (no hay base de datos), así se prueba
 * solo la lógica de decisión del runner, en milisegundos.
 */
class AdminInicialRunnerTest {

    private UsuarioAdminRepository repository;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(); // el real: queremos ver el hash

    @BeforeEach
    void setUp() {
        repository = mock(UsuarioAdminRepository.class);
    }

    @Test
    void creaLaAdminConLaContrasenaHasheada() {
        when(repository.count()).thenReturn(0L);
        var runner = new AdminInicialRunner(repository, passwordEncoder,
                new AdminProperties("Duena@Blest.com", "clave-secreta-123"));

        runner.run(null);

        // ArgumentCaptor "atrapa" lo que se le pasó a save() para poder revisarlo
        var captor = ArgumentCaptor.forClass(UsuarioAdmin.class);
        verify(repository).save(captor.capture());
        var guardada = captor.getValue();

        assertThat(guardada.getEmail()).isEqualTo("duena@blest.com");
        assertThat(guardada.getPasswordHash())
                .isNotEqualTo("clave-secreta-123")   // nunca la contraseña tal cual (RN-2)
                .startsWith("$2");                   // formato BCrypt
        assertThat(passwordEncoder.matches("clave-secreta-123", guardada.getPasswordHash())).isTrue();
    }

    @Test
    void noHaceNadaSiYaExisteUnaAdmin() {
        when(repository.count()).thenReturn(1L);
        var runner = new AdminInicialRunner(repository, passwordEncoder,
                new AdminProperties("duena@blest.com", "clave-secreta-123"));

        runner.run(null);

        verify(repository, never()).save(any());
    }

    @Test
    void noCreaNadaSiFaltanLasVariables() {
        when(repository.count()).thenReturn(0L);
        var runner = new AdminInicialRunner(repository, passwordEncoder, new AdminProperties("", ""));

        runner.run(null);

        verify(repository, never()).save(any());
    }
}

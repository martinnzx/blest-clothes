package com.blest.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.blest.auth.config.JwtProperties;
import com.blest.auth.domain.UsuarioAdmin;
import com.blest.auth.dto.LoginRequest;
import com.blest.auth.repository.UsuarioAdminRepository;

/**
 * Test unitario del login. El repositorio es un doble de Mockito; BCrypt y el JWT son los reales,
 * así podemos abrir el token fabricado y revisar qué tiene adentro.
 */
class AuthServiceTest {

    private static final String SECRETO = "clave-de-test-de-al-menos-32-caracteres!!";
    private static final Instant AHORA = Instant.now().truncatedTo(ChronoUnit.SECONDS);

    private UsuarioAdminRepository repository;
    private BCryptPasswordEncoder passwordEncoder;
    private JwtDecoder jwtDecoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        repository = mock(UsuarioAdminRepository.class);
        // spy = el BCrypt real, pero "espiado" para poder verificar cómo se lo llamó. Fuerza 4 = rápido para tests.
        passwordEncoder = spy(new BCryptPasswordEncoder(4));
        var clave = new SecretKeySpec(SECRETO.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        var jwtEncoder = NimbusJwtEncoder.withSecretKey(clave).algorithm(MacAlgorithm.HS256).build();
        jwtDecoder = NimbusJwtDecoder.withSecretKey(clave).macAlgorithm(MacAlgorithm.HS256).build();
        var relojFijo = Clock.fixed(AHORA, ZoneOffset.UTC); // "la hora" es siempre AHORA

        authService = new AuthService(repository, passwordEncoder, jwtEncoder,
                new JwtProperties(SECRETO, Duration.ofHours(8)), relojFijo);
    }

    private void existeLaAdmin(String email, String password) {
        var admin = new UsuarioAdmin(email, passwordEncoder.encode(password));
        when(repository.findByEmail(email)).thenReturn(Optional.of(admin));
    }

    @Test
    void conCredencialesCorrectasDevuelveUnTokenDe8Horas() { // CA-1, CA-5
        existeLaAdmin("duena@blest.com", "clave-correcta");

        var respuesta = authService.login(new LoginRequest("duena@blest.com", "clave-correcta"));

        assertThat(respuesta.expiraEn()).isEqualTo(AHORA.plus(Duration.ofHours(8)));
        // Abrimos la pulsera con el decoder: si la firma no fuera válida, esto tiraría excepción
        var jwt = jwtDecoder.decode(respuesta.token());
        assertThat(jwt.getSubject()).isEqualTo("duena@blest.com");
        assertThat(jwt.getIssuedAt()).isEqualTo(AHORA);
        assertThat(jwt.getExpiresAt()).isEqualTo(AHORA.plus(Duration.ofHours(8)));
    }

    @Test
    void elEmailSeNormalizaAntesDeBuscar() {
        existeLaAdmin("duena@blest.com", "clave-correcta");

        var respuesta = authService.login(new LoginRequest("  Duena@Blest.COM ", "clave-correcta"));

        assertThat(respuesta.token()).isNotBlank();
    }

    @Test
    void conContrasenaIncorrectaLanzaCredencialesInvalidas() { // CA-2
        existeLaAdmin("duena@blest.com", "clave-correcta");

        assertThatThrownBy(() -> authService.login(new LoginRequest("duena@blest.com", "otra-clave")))
                .isInstanceOf(CredencialesInvalidasException.class)
                .hasMessage("Email o contraseña incorrectos");
    }

    @Test
    void conEmailInexistenteLanzaLaMismaExcepcionYIgualComparaConBCrypt() { // CA-2
        when(repository.findByEmail("nadie@blest.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nadie@blest.com", "lo-que-sea")))
                .isInstanceOf(CredencialesInvalidasException.class)
                .hasMessage("Email o contraseña incorrectos");

        // Se hizo la comparación "de mentira" (contra el ataque de tiempo)
        verify(passwordEncoder).matches(eq("lo-que-sea"), anyString());
    }
}

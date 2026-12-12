package com.blest.auth.service;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.auth.config.JwtProperties;
import com.blest.auth.domain.UsuarioAdmin;
import com.blest.auth.dto.LoginRequest;
import com.blest.auth.dto.LoginResponse;
import com.blest.auth.repository.UsuarioAdminRepository;

/**
 * El login: revisa email y contraseña y, si están bien, fabrica la pulsera (JWT).
 */
@Service
public class AuthService {

    private final UsuarioAdminRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final JwtProperties jwtProperties;
    private final Clock clock;

    /**
     * Un hash BCrypt "de mentira", calculado una vez al arrancar. Se usa cuando el email no existe,
     * para que ese caso tarde lo mismo que una contraseña incorrecta (ver login()).
     */
    private final String hashFicticio;

    public AuthService(UsuarioAdminRepository repository, PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder, JwtProperties jwtProperties, Clock clock) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.jwtProperties = jwtProperties;
        this.clock = clock;
        this.hashFicticio = passwordEncoder.encode("contrasena-ficticia-para-igualar-tiempos");
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        Optional<UsuarioAdmin> admin = repository.findByEmail(UsuarioAdmin.normalizarEmail(request.email()));

        if (admin.isEmpty()) {
            // Comparación que sabemos que va a fallar, solo para gastar el mismo tiempo que BCrypt
            // con un email real. Sin esto, midiendo cuánto tarda la respuesta se podría saber
            // qué emails existen (ataque de tiempo).
            passwordEncoder.matches(request.password(), hashFicticio);
            throw new CredencialesInvalidasException();
        }

        if (!passwordEncoder.matches(request.password(), admin.get().getPasswordHash())) {
            throw new CredencialesInvalidasException();
        }

        return emitirToken(admin.get().getEmail());
    }

    /** Fabrica la pulsera: quién es (sub), cuándo se emitió (iat) y cuándo vence (exp). */
    private LoginResponse emitirToken(String email) {
        Instant ahora = clock.instant();
        Instant vence = ahora.plus(jwtProperties.expiracion()); // 8 h (CA-5)

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(email)
                .issuedAt(ahora)
                .expiresAt(vence)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build(); // firmado con la clave secreta

        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token, vence);
    }
}

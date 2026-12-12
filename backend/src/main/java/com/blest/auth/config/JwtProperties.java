package com.blest.auth.config;

import java.time.Duration;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Configuración de los tokens JWT, leída de {@code blest.jwt.*} en application.yml.
 *
 * @param secret     clave para firmar y verificar los tokens (HS256 pide al menos 32 bytes)
 * @param expiracion cuánto dura un token desde que se emite (8 h según la spec 001)
 */
@Validated // si la configuración no cumple las reglas de abajo, la app no arranca y avisa
@ConfigurationProperties("blest.jwt")
public record JwtProperties(
        @NotBlank @Size(min = 32, message = "debe tener al menos 32 caracteres") String secret,
        @NotNull Duration expiracion) {
}

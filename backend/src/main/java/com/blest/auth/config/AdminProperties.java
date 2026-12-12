package com.blest.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Datos de la cuenta de la dueña, leídos de {@code blest.admin.*} (variables ADMIN_EMAIL y ADMIN_PASSWORD).
 * Pueden venir vacíos: en ese caso no se crea ninguna cuenta (ver AdminInicialRunner).
 */
@ConfigurationProperties("blest.admin")
public record AdminProperties(String email, String password) {

    /** true si están los dos datos necesarios para crear la cuenta. */
    public boolean estaCompleta() {
        return email != null && !email.isBlank() && password != null && !password.isBlank();
    }
}

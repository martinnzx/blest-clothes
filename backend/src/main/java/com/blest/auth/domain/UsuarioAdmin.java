package com.blest.auth.domain;

import java.time.Instant;
import java.util.Locale;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * La cuenta de la dueña: una fila de la tabla usuario_admin (migración V1).
 */
@Entity
@Table(name = "usuario_admin")
public class UsuarioAdmin {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // el id lo genera Postgres (BIGSERIAL)
    private Long id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash; // el hash BCrypt, nunca la contraseña

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected UsuarioAdmin() {
    }

    /**
     * @param email        se guarda en minúsculas, así "Ana@Blest.com" y "ana@blest.com" son la misma cuenta
     * @param passwordHash la contraseña ya hasheada con BCrypt
     */
    public UsuarioAdmin(String email, String passwordHash) {
        this.email = normalizarEmail(email);
        this.passwordHash = passwordHash;
        this.creadoEn = Instant.now();
    }

    /** Misma regla en todos lados: sin espacios alrededor y en minúsculas. */
    public static String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }
}

package com.blest.auth.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.blest.auth.domain.UsuarioAdmin;

/**
 * Acceso a la tabla usuario_admin. Spring Data genera la implementación a partir de los nombres
 * de los métodos: findByEmail se traduce a "SELECT ... WHERE email = ?".
 */
public interface UsuarioAdminRepository extends JpaRepository<UsuarioAdmin, Long> {

    /** Recibir el email ya normalizado (ver {@link UsuarioAdmin#normalizarEmail}). */
    Optional<UsuarioAdmin> findByEmail(String email);
}

package com.blest.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Lo que manda el formulario de login. Las anotaciones validan los datos antes de llegar al service:
 * si algo no cumple, Spring responde 400 sin ejecutar el login (CA-3).
 */
public record LoginRequest(
        @NotBlank(message = "El email es obligatorio")
        @Email(message = "El email no tiene un formato válido")
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        String password) {
}

package com.blest.catalogo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Lo que manda el formulario para crear o editar un color (CA-7, CA-8).
 * El hex se valida con una expresión regular: "#" y 6 dígitos hexadecimales, ej. #FF00AA.
 * Es la misma regla que el CHECK de la tabla, así el error llega como 400 con el campo marcado.
 */
public record ColorRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 30, message = "El nombre puede tener hasta 30 caracteres")
        String nombre,

        @NotBlank(message = "La muestra es obligatoria")
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "La muestra tiene que ser un color válido (#RRGGBB)")
        String hex) {
}

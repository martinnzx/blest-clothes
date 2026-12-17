package com.blest.catalogo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Lo que manda el formulario para crear o renombrar un talle. El orden se cambia aparte. */
public record TalleRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 20, message = "El nombre puede tener hasta 20 caracteres")
        String nombre) {
}

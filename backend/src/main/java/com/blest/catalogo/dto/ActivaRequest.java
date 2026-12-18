package com.blest.catalogo.dto;

import jakarta.validation.constraints.NotNull;

/** El interruptor "Activa" de la pantalla de la prenda: {"activa": true} o {"activa": false}. */
public record ActivaRequest(
        @NotNull(message = "Falta indicar si la prenda queda activa o no")
        Boolean activa) {
}

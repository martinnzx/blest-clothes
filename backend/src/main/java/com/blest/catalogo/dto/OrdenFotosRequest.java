package com.blest.catalogo.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

/**
 * El orden nuevo de las fotos de una prenda: todos sus ids, de la portada a la última (CA-20).
 * Igual que OrdenTallesRequest.
 */
public record OrdenFotosRequest(
        @NotEmpty(message = "La lista de fotos es obligatoria")
        List<@NotNull(message = "La lista de fotos tiene un id vacío") Long> ids) {
}

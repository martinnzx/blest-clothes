package com.blest.catalogo.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

/**
 * El orden nuevo de los talles: todos los ids, del primero al último.
 * Ejemplo: {"ids": [2, 1, 3]} deja primero al talle 2.
 */
public record OrdenTallesRequest(
        @NotEmpty(message = "La lista de talles es obligatoria")
        List<@NotNull(message = "La lista de talles tiene un id vacío") Long> ids) {
}

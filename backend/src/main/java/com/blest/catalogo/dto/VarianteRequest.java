package com.blest.catalogo.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Una variante nueva: talle + color + stock (CA-12).
 * El stock es BigDecimal por lo mismo que el precio de PrendaRequest: para rechazar los decimales (CA-14).
 */
public record VarianteRequest(
        @NotNull(message = "El talle es obligatorio")
        Long talleId,

        @NotNull(message = "El color es obligatorio")
        Long colorId,

        @NotNull(message = "El stock es obligatorio")
        @PositiveOrZero(message = "El stock no puede ser negativo")
        @Digits(integer = 9, fraction = 0, message = "El stock tiene que ser un número entero")
        BigDecimal stock) {
}

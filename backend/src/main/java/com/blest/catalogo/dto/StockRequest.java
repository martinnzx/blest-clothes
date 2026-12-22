package com.blest.catalogo.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * El stock nuevo de una variante (CA-14): un entero ≥ 0 (RN-1).
 *
 * @param stockAnterior el que mostraba la pantalla. Si ya no es el actual (por ejemplo, porque entró una
 *                      venta), el cambio se rechaza: escribirlo borraría el descuento de esa venta.
 */
public record StockRequest(
        @NotNull(message = "El stock es obligatorio")
        @PositiveOrZero(message = "El stock no puede ser negativo")
        @Digits(integer = 9, fraction = 0, message = "El stock tiene que ser un número entero")
        BigDecimal stock,

        @NotNull(message = "Falta el stock anterior")
        BigDecimal stockAnterior) {
}

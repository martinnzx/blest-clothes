package com.blest.ventas.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Una línea del pedido de alta de venta: qué variante se vendió y cuántas unidades (1 a 999).
 * La cantidad llega como BigDecimal para rechazar decimales (como en StockRequest).
 */
public record LineaVentaRequest(
        @NotNull(message = "La variante es obligatoria")
        Long varianteId,

        @NotNull(message = "La cantidad es obligatoria")
        @Positive(message = "La cantidad tiene que ser mayor que 0")
        @Max(value = 999, message = "La cantidad puede ser hasta 999")
        @Digits(integer = 9, fraction = 0, message = "La cantidad tiene que ser un número entero")
        BigDecimal cantidad) {
}

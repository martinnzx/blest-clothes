package com.blest.ventas.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import com.blest.ventas.domain.MedioPago;

/**
 * Datos para registrar una venta (CA-6 a CA-12, CA-25, CA-26).
 * El total llega como BigDecimal para rechazar decimales y admite hasta 12 dígitos enteros.
 */
public record VentaRequest(
        @NotNull(message = "La clave de la venta es obligatoria")
        UUID clave,

        @NotNull(message = "La fecha es obligatoria")
        LocalDate fecha,

        @NotNull(message = "El total es obligatorio")
        @Positive(message = "El total tiene que ser mayor que 0")
        @Digits(integer = 12, fraction = 0, message = "El total tiene que ser un número entero")
        BigDecimal total,

        MedioPago medioPago,

        @NotNull(message = "La venta tiene que tener al menos una prenda")
        @Size(min = 1, max = 50, message = "La venta puede tener entre 1 y 50 líneas")
        @Valid
        List<@NotNull(message = "La línea es obligatoria") LineaVentaRequest> lineas) {
}

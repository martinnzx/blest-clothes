package com.blest.ventas.dto;

import java.time.LocalDate;

/**
 * Una tarjeta del listado de ventas del panel (CA-16).
 */
public record VentaTarjetaResponse(
        Long id,
        LocalDate fecha,
        long total,
        long unidades,
        boolean anulada) {
}

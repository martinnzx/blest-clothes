package com.blest.ventas.dto;

/**
 * Totales del período para la cabecera del listado de ventas, sin contar anuladas (CA-17).
 */
public record ResumenVentasResponse(long cantidad, long total) {
}

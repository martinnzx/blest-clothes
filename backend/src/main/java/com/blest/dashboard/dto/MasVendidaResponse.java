package com.blest.dashboard.dto;

/**
 * Una prenda dentro del ranking de más vendidas del mes actual, por unidades (CA-15, CA-17).
 */
public record MasVendidaResponse(
        Long prendaId,
        String nombre,
        String portadaUrl,
        boolean activa,
        long unidades) {
}

package com.blest.dashboard.dto;

import java.util.List;

/**
 * Una prenda activa que tiene al menos una variante con stock bajo o agotada (CA-4, CA-5).
 */
public record AlertaStockResponse(
        Long prendaId,
        String nombre,
        String portadaUrl,
        List<VarianteEnAlertaResponse> variantes) {
}

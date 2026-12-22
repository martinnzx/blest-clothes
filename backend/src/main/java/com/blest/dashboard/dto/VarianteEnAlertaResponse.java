package com.blest.dashboard.dto;

/**
 * Una variante (talle y color) con stock bajo dentro de una alerta del dashboard (CA-4).
 */
public record VarianteEnAlertaResponse(String talle, String color, int stock) {
}

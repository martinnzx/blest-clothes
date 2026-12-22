package com.blest.dashboard.dto;

import java.util.List;

import com.blest.ventas.dto.ResumenVentasResponse;

/**
 * Respuesta completa del inicio del panel admin (GET /api/admin/dashboard).
 */
public record DashboardResponse(
        List<AlertaStockResponse> alertas,
        ResumenVentasResponse hoy,
        ResumenVentasResponse mes,
        List<MasVendidaResponse> masVendidas) {
}

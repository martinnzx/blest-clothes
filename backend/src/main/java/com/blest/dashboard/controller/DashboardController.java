package com.blest.dashboard.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.blest.dashboard.dto.DashboardResponse;
import com.blest.dashboard.service.DashboardService;

/**
 * Datos del inicio del panel admin: alertas de stock bajo, ventas de hoy y del mes, y más vendidas.
 * Protegido por JWT bajo /api/admin/** (RN-7).
 */
@RestController
@RequestMapping("/api/admin/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping
    public DashboardResponse obtener() {
        return service.obtener();
    }
}

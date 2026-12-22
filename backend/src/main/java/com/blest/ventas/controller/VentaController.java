package com.blest.ventas.controller;

import java.net.URI;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.blest.ventas.dto.VentaDetalleResponse;
import com.blest.ventas.dto.VentaRequest;
import com.blest.ventas.service.VentaService;

/**
 * Endpoints del panel admin para registrar ventas (HU-005.1 a HU-005.3).
 */
@RestController
@RequestMapping("/api/admin/ventas")
public class VentaController {

    private final VentaService service;

    public VentaController(VentaService service) {
        this.service = service;
    }

    /**
     * POST → 201 con Location y el detalle si es una venta nueva; 200 si la clave ya estaba
     * registrada (idempotencia, CA-8).
     */
    @PostMapping
    public ResponseEntity<VentaDetalleResponse> registrar(@Valid @RequestBody VentaRequest request) {
        VentaService.ResultadoRegistro resultado = service.registrar(request);
        if (resultado.creada()) {
            URI ubicacion = URI.create("/api/admin/ventas/" + resultado.venta().id());
            return ResponseEntity.created(ubicacion).body(resultado.venta());
        }
        return ResponseEntity.ok(resultado.venta());
    }
}

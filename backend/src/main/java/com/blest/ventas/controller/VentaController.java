package com.blest.ventas.controller;

import java.net.URI;

import jakarta.validation.Valid;

import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.blest.shared.PaginaResponse;
import com.blest.ventas.dto.ResumenVentasResponse;
import com.blest.ventas.dto.VentaDetalleResponse;
import com.blest.ventas.dto.VentaRequest;
import com.blest.ventas.dto.VentaTarjetaResponse;
import com.blest.ventas.service.Periodo;
import com.blest.ventas.service.VentaConsultaService;
import com.blest.ventas.service.VentaService;

/**
 * Endpoints del panel admin para registrar y consultar ventas (HU-005.1 a HU-005.4).
 */
@RestController
@RequestMapping("/api/admin/ventas")
public class VentaController {

    private final VentaService service;
    private final VentaConsultaService consulta;

    public VentaController(VentaService service, VentaConsultaService consulta) {
        this.service = service;
        this.consulta = consulta;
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

    /**
     * GET ?periodo=&page= → página de 20 tarjetas ordenadas por fecha e id descendentes (CA-16, CA-17).
     */
    @GetMapping
    public PaginaResponse<VentaTarjetaResponse> listar(
            @RequestParam(defaultValue = "todas") Periodo periodo,
            @PageableDefault(size = 20) Pageable pageable) {
        return consulta.listar(periodo, pageable);
    }

    /** GET /resumen?periodo= → cantidad y total cobrado del período, sin anuladas (CA-17). */
    @GetMapping("/resumen")
    public ResumenVentasResponse resumen(@RequestParam(defaultValue = "todas") Periodo periodo) {
        return consulta.resumen(periodo);
    }

    /** GET /{id} → el detalle de una venta, o 404 si no existe (CA-18, CA-19). */
    @GetMapping("/{id}")
    public VentaDetalleResponse detalle(@PathVariable Long id) {
        return consulta.detalle(id);
    }

    /** POST /{id}/anulacion → 200 con el detalle anulado, 404 si no existe, 409 si ya estaba anulada (CA-21, CA-22). */
    @PostMapping("/{id}/anulacion")
    public VentaDetalleResponse anular(@PathVariable Long id) {
        return service.anular(id);
    }
}

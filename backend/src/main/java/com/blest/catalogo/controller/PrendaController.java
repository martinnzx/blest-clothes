package com.blest.catalogo.controller;

import java.net.URI;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.blest.catalogo.dto.ActivaRequest;
import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.dto.StockRequest;
import com.blest.catalogo.dto.VarianteRequest;
import com.blest.catalogo.dto.VarianteResponse;
import com.blest.catalogo.service.PrendaService;

/**
 * Las prendas del panel: sus datos (HU-002.4), sus variantes (HU-002.5), activar (HU-002.7) y borrar
 * (HU-002.8). El listado llega en la T12; las fotos tienen su propio controller (FotoController).
 * Errores: 400 con "errores" por campo si los datos no son válidos · 404 si la prenda no existe ·
 * 409 si la categoría, el talle o el color elegido ya no existe, o por las reglas de las variantes.
 */
@RestController
@RequestMapping("/api/admin/prendas")
public class PrendaController {

    private final PrendaService service;

    public PrendaController(PrendaService service) {
        this.service = service;
    }

    /**
     * POST → 201 con el detalle de la prenda creada (inactiva) y su dirección en el header Location.
     * Con el id del cuerpo, el frontend pasa a la pantalla de edición (CA-9).
     */
    @PostMapping
    public ResponseEntity<PrendaDetalleResponse> crear(@Valid @RequestBody PrendaRequest request) {
        PrendaDetalleResponse creada = service.crear(request);
        return ResponseEntity.created(URI.create("/api/admin/prendas/" + creada.id())).body(creada);
    }

    /** GET /{id} → el detalle: datos, variantes y fotos. */
    @GetMapping("/{id}")
    public PrendaDetalleResponse detalle(@PathVariable Long id) {
        return service.detalle(id);
    }

    /** PUT /{id} → 200 con el detalle actualizado (CA-11). */
    @PutMapping("/{id}")
    public PrendaDetalleResponse editar(@PathVariable Long id, @Valid @RequestBody PrendaRequest request) {
        return service.editar(id, request);
    }

    /** PUT /{id}/activa {"activa": true|false} → 200 con el detalle (CA-23, CA-26). 409 con lo que falta (CA-24). */
    @PutMapping("/{id}/activa")
    public PrendaDetalleResponse cambiarActiva(@PathVariable Long id, @Valid @RequestBody ActivaRequest request) {
        return service.cambiarActiva(id, request);
    }

    /** DELETE /{id} → 204 si estaba inactiva (CA-27). 409 "Desactivala antes de borrarla" si está activa. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        service.borrar(id);
    }

    // ---- Variantes (HU-002.5): cada cambio se guarda en el momento, con su propio pedido ----

    /** POST /{id}/variantes {"talleId", "colorId", "stock"} → 201 con la variante (CA-12, CA-13). */
    @PostMapping("/{id}/variantes")
    @ResponseStatus(HttpStatus.CREATED)
    public VarianteResponse agregarVariante(@PathVariable Long id, @Valid @RequestBody VarianteRequest request) {
        return service.agregarVariante(id, request);
    }

    /** PUT /{id}/variantes/{varianteId} {"stock"} → 200 con la variante (CA-14). */
    @PutMapping("/{id}/variantes/{varianteId}")
    public VarianteResponse cambiarStock(@PathVariable Long id, @PathVariable Long varianteId,
            @Valid @RequestBody StockRequest request) {
        return service.cambiarStock(id, varianteId, request);
    }

    /** DELETE /{id}/variantes/{varianteId} → 204 (CA-16). 409 si es la última de una prenda activa (CA-25). */
    @DeleteMapping("/{id}/variantes/{varianteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quitarVariante(@PathVariable Long id, @PathVariable Long varianteId) {
        service.quitarVariante(id, varianteId);
    }
}

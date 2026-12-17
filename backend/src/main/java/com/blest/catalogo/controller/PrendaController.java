package com.blest.catalogo.controller;

import java.net.URI;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.service.PrendaService;

/**
 * Las prendas del panel (HU-002.4). El listado, las variantes, las fotos y el borrado llegan en las
 * tareas siguientes.
 * Errores: 400 con "errores" por campo si los datos no son válidos · 404 si la prenda no existe ·
 * 409 si la categoría elegida ya no existe.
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
}

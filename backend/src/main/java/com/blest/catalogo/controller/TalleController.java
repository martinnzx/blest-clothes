package com.blest.catalogo.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.blest.catalogo.dto.OrdenTallesRequest;
import com.blest.catalogo.dto.TalleRequest;
import com.blest.catalogo.dto.TalleResponse;
import com.blest.catalogo.service.TalleService;

/**
 * Los talles del panel (HU-002.2). Mismas reglas que las categorías, más el reordenamiento.
 * Errores: 400 si el nombre falta o es muy largo · 404 si el talle no existe ·
 * 409 si el nombre se repite, si está en uso al borrarlo o si la lista para reordenar quedó vieja.
 */
@RestController
@RequestMapping("/api/admin/talles")
public class TalleController {

    private final TalleService service;

    public TalleController(TalleService service) {
        this.service = service;
    }

    /** GET → todos, en su orden, con su cantidad de variantes (CA-5). */
    @GetMapping
    public List<TalleResponse> listar() {
        return service.listar();
    }

    /** POST {"nombre": "..."} → 201 con el talle creado, al final de la lista. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TalleResponse crear(@Valid @RequestBody TalleRequest request) {
        return service.crear(request);
    }

    /**
     * PUT /orden {"ids": [...]} → 200 con la lista en el orden nuevo (CA-6).
     * Spring prefiere la ruta fija "/orden" antes que "/{id}", así que no se confunden.
     */
    @PutMapping("/orden")
    public List<TalleResponse> reordenar(@Valid @RequestBody OrdenTallesRequest request) {
        return service.reordenar(request);
    }

    /** PUT /{id} {"nombre": "..."} → 200 con el talle renombrado. */
    @PutMapping("/{id}")
    public TalleResponse renombrar(@PathVariable Long id, @Valid @RequestBody TalleRequest request) {
        return service.renombrar(id, request);
    }

    /** DELETE /{id} → 204 si se borró (CA-6). La confirmación la pide el frontend antes. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        service.borrar(id);
    }
}

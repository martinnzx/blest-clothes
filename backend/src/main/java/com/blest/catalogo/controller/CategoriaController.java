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

import com.blest.catalogo.dto.CategoriaRequest;
import com.blest.catalogo.dto.CategoriaResponse;
import com.blest.catalogo.service.CategoriaService;

/**
 * Las categorías del panel (HU-002.1). Está bajo /api/admin, así que solo entra la dueña con su pulsera.
 * Errores: 400 si el nombre falta o es muy largo · 404 si la categoría no existe ·
 * 409 si el nombre se repite o si tiene prendas al borrarla.
 */
@RestController
@RequestMapping("/api/admin/categorias")
public class CategoriaController {

    private final CategoriaService service;

    public CategoriaController(CategoriaService service) {
        this.service = service;
    }

    /** GET → todas, ordenadas por nombre, con su cantidad de prendas (CA-1). */
    @GetMapping
    public List<CategoriaResponse> listar() {
        return service.listar();
    }

    /** POST {"nombre": "..."} → 201 con la categoría creada (CA-2). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaResponse crear(@Valid @RequestBody CategoriaRequest request) {
        return service.crear(request);
    }

    /** PUT /{id} {"nombre": "..."} → 200 con la categoría renombrada (CA-3). */
    @PutMapping("/{id}")
    public CategoriaResponse renombrar(@PathVariable Long id, @Valid @RequestBody CategoriaRequest request) {
        return service.renombrar(id, request);
    }

    /** DELETE /{id} → 204 si se borró (CA-4). La confirmación la pide el frontend antes. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        service.borrar(id);
    }
}

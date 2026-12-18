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

import com.blest.catalogo.dto.ColorRequest;
import com.blest.catalogo.dto.ColorResponse;
import com.blest.catalogo.service.ColorService;

/**
 * Los colores del panel (HU-002.3).
 * Errores: 400 si falta el nombre o la muestra no es #RRGGBB · 404 si el color no existe ·
 * 409 si el nombre se repite o si está en uso al borrarlo.
 */
@RestController
@RequestMapping("/api/admin/colores")
public class ColorController {

    private final ColorService service;

    public ColorController(ColorService service) {
        this.service = service;
    }

    /** GET → todos, por nombre, con su muestra y su cantidad de variantes. */
    @GetMapping
    public List<ColorResponse> listar() {
        return service.listar();
    }

    /** POST {"nombre": "...", "hex": "#RRGGBB"} → 201 con el color creado (CA-7). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ColorResponse crear(@Valid @RequestBody ColorRequest request) {
        return service.crear(request);
    }

    /** PUT /{id} {"nombre": "...", "hex": "#RRGGBB"} → 200 con el color editado (CA-7). */
    @PutMapping("/{id}")
    public ColorResponse editar(@PathVariable Long id, @Valid @RequestBody ColorRequest request) {
        return service.editar(id, request);
    }

    /** DELETE /{id} → 204 si se borró (CA-8). La confirmación la pide el frontend antes. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id) {
        service.borrar(id);
    }
}

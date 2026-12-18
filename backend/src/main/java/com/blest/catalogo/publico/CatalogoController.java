package com.blest.catalogo.publico;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * El catálogo público (feature 003): solo GET y sin token, porque SecurityConfig deja pasar
 * /api/public/**. Errores: 404 si la prenda no existe o está inactiva.
 */
@RestController
@RequestMapping("/api/public")
public class CatalogoController {

    private final CatalogoService service;

    public CatalogoController(CatalogoService service) {
        this.service = service;
    }

    /** El detalle de una prenda activa, sin el número de stock (CA-14, CA-25, RN-2). */
    @GetMapping("/prendas/{id}")
    public PrendaPublicaDetalle detalle(@PathVariable Long id) {
        return service.detalle(id);
    }
}

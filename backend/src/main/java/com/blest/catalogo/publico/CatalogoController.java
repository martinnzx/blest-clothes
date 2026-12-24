package com.blest.catalogo.publico;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.blest.shared.PaginaResponse;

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

    /**
     * GET ?q=&categoriaId=&talleId=&colorId=&orden=&page= → una página de 12 tarjetas (CA-1 a CA-13).
     * Todo es opcional y se combina. talleId y colorId se pueden repetir (?talleId=1&talleId=3):
     * dentro de cada uno es "o", y entre filtros es "y". orden: nuevas (por defecto), precio-asc o
     * precio-desc; otro valor → 400 (ver OrdenConverter). No se acepta size: la página es fija.
     */
    @GetMapping("/prendas")
    public PaginaResponse<PrendaPublicaTarjeta> listar(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(name = "talleId", required = false) List<Long> talleIds,
            @RequestParam(name = "colorId", required = false) List<Long> colorIds,
            @RequestParam(required = false) Orden orden,
            @RequestParam(defaultValue = "0") int page) {
        return service.listar(q, categoriaId, talleIds, colorIds, orden, page);
    }

    /** GET → la pantalla de inicio: las categorías con su foto y las recién llegadas (CA-9 a CA-13 del rediseño). */
    @GetMapping("/inicio")
    public InicioPublico inicio() {
        return service.inicio();
    }

    /** GET → las categorías, talles y colores que devuelven alguna prenda (CA-6, CA-7). */
    @GetMapping("/filtros")
    public FiltrosPublicos filtros() {
        return service.filtros();
    }

    /** El detalle de una prenda activa, sin el número de stock (CA-14, CA-25, RN-2). */
    @GetMapping("/prendas/{id}")
    public PrendaPublicaDetalle detalle(@PathVariable Long id) {
        return service.detalle(id);
    }
}

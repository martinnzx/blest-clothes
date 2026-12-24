package com.blest.catalogo.publico;

import java.util.List;

/**
 * Lo que necesita la pantalla de inicio del catálogo, en un solo pedido (HU-2 del rediseño visual).
 * Sin el número de stock ni prendas inactivas (RN-4). Sin datos, las listas van vacías, nunca null.
 *
 * @param categorias     las que tienen prendas activas, de más a menos prendas y después por nombre (RN-2). Van
 *                       todas y no solo las cuatro que se muestran: la portada puede apuntar a otra
 * @param recienLlegadas hasta 5, con el mismo orden que el catálogo: las sin stock, al final
 */
public record InicioPublico(List<CategoriaConFoto> categorias, List<PrendaPublicaTarjeta> recienLlegadas) {

    /** @param fotoUrl la mediana de la prenda más nueva de la categoría, con prioridad para las que tienen stock (RN-3) */
    public record CategoriaConFoto(Long id, String nombre, String fotoUrl) {
    }
}

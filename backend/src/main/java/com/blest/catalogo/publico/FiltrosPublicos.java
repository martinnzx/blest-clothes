package com.blest.catalogo.publico;

import java.util.List;

/**
 * Las opciones de filtro del catálogo público, en una sola respuesta (CA-6, CA-7): los chips de
 * categoría y el panel de talles y colores. Solo vienen las opciones que devuelven alguna prenda.
 *
 * @param categorias por nombre
 * @param talles     en su orden (S &lt; M &lt; L…)
 * @param colores    por nombre, con la muestra para dibujar el circulito
 */
public record FiltrosPublicos(List<Opcion> categorias, List<Opcion> talles, List<ColorOpcion> colores) {

    public record Opcion(Long id, String nombre) {
    }

    public record ColorOpcion(Long id, String nombre, String muestra) {
    }
}

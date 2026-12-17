package com.blest.catalogo.dto;

import java.time.Instant;
import java.util.List;

/**
 * Todo lo que muestra la pantalla de edición de una prenda.
 *
 * @param variantes ordenadas como se muestran: por el orden del talle y después por el nombre del color
 * @param fotos     en su orden; la primera es la portada
 */
public record PrendaDetalleResponse(
        Long id,
        String nombre,
        String descripcion,
        int precio,
        CategoriaRef categoria,
        boolean activa,
        Instant creadoEn,
        Instant actualizadoEn,
        List<VarianteResponse> variantes,
        List<FotoResponse> fotos) {

    /** La categoría, solo con lo que hace falta para mostrarla y para el selector del formulario. */
    public record CategoriaRef(Long id, String nombre) {
    }
}

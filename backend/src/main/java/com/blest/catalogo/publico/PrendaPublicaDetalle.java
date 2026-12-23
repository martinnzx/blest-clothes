package com.blest.catalogo.publico;

import java.util.List;

import com.blest.catalogo.dto.FotoResponse;

/**
 * El detalle de una prenda para el catálogo público (HU-003.4 y HU-003.5).
 * A diferencia del detalle del admin (PrendaDetalleResponse), no trae el stock, ni si está activa,
 * ni las fechas (RN-2). Las fotos sí se comparten con el admin: solo tienen URLs públicas.
 *
 * @param categoriaId para "Ver más" de su categoría (CA-28 del rediseño visual)
 * @param categoria   el nombre de la categoría
 * @param fotos       en su orden; la primera es la portada
 * @param variantes   ordenadas por el orden del talle y después por el nombre del color
 * @param sinStock    true si ninguna variante tiene stock (RN-3, CA-21)
 */
public record PrendaPublicaDetalle(
        Long id,
        String nombre,
        String descripcion,
        Long categoriaId,
        String categoria,
        int precio,
        List<FotoResponse> fotos,
        List<VariantePublica> variantes,
        boolean sinStock) {
}

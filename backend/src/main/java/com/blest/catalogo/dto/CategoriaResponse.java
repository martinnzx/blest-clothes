package com.blest.catalogo.dto;

/**
 * Una categoría tal como la ve la pantalla de Listas.
 *
 * @param cantidadPrendas cuántas prendas la usan (CA-1); si es más de 0, no se puede borrar
 */
public record CategoriaResponse(Long id, String nombre, long cantidadPrendas) {
}

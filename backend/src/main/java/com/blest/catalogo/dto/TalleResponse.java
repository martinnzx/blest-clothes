package com.blest.catalogo.dto;

/**
 * Un talle tal como lo ve la pantalla de Listas.
 *
 * @param cantidadVariantes cuántas variantes lo usan (CA-6); si es más de 0, no se puede borrar
 */
public record TalleResponse(Long id, String nombre, int orden, long cantidadVariantes) {
}

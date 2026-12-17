package com.blest.catalogo.dto;

/**
 * Un color tal como lo ve la pantalla de Listas.
 *
 * @param hex               la muestra, siempre en mayúsculas (#FF00AA)
 * @param cantidadVariantes cuántas variantes lo usan; si es más de 0, no se puede borrar
 */
public record ColorResponse(Long id, String nombre, String hex, long cantidadVariantes) {
}

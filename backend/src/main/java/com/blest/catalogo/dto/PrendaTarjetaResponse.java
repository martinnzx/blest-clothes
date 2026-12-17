package com.blest.catalogo.dto;

/**
 * Una prenda en el listado: lo que muestra su tarjeta (CA-28).
 *
 * @param categoria    el nombre de la categoría
 * @param stockTotal   la suma del stock de todas sus variantes (0 si no tiene)
 * @param portadaUrl   la miniatura de la portada, o null si todavía no tiene fotos
 */
public record PrendaTarjetaResponse(
        Long id,
        String nombre,
        String categoria,
        int precio,
        boolean activa,
        long stockTotal,
        String portadaUrl) {
}

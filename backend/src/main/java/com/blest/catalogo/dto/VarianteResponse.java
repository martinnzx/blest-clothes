package com.blest.catalogo.dto;

/** Una variante de una prenda, con su talle y su color ya resueltos para mostrarlos. */
public record VarianteResponse(Long id, TalleRef talle, ColorRef color, int stock) {

    public record TalleRef(Long id, String nombre) {
    }

    /** Con el hex, para dibujar el circulito del color. */
    public record ColorRef(Long id, String nombre, String hex) {
    }
}

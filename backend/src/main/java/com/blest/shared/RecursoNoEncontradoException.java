package com.blest.shared;

/**
 * Lo que se pidió no existe (una prenda, una categoría...) → 404.
 * El mensaje se muestra tal cual en la pantalla, así que va en castellano y para la dueña.
 */
public class RecursoNoEncontradoException extends RuntimeException {

    public RecursoNoEncontradoException(String mensaje) {
        super(mensaje);
    }
}

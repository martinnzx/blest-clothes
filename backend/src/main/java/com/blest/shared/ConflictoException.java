package com.blest.shared;

/**
 * La acción choca con el estado actual de los datos → 409. Por ejemplo: un nombre repetido,
 * una categoría en uso o activar una prenda sin fotos (spec 002, RN-8).
 * El mensaje se muestra tal cual en la pantalla, así que va en castellano y para la dueña.
 */
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}

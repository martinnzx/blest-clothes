package com.blest.shared;

/**
 * Lo que mandó el usuario no sirve y Bean Validation no lo puede detectar → 400.
 * Por ejemplo, un archivo que dice ser una foto pero no es una imagen JPEG o PNG (CA-18).
 * El mensaje se muestra tal cual en la pantalla, así que va en castellano y para la dueña.
 */
public class DatosInvalidosException extends RuntimeException {

    public DatosInvalidosException(String mensaje) {
        super(mensaje);
    }
}

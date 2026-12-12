package com.blest.auth.service;

/**
 * Login fallido. Es la MISMA excepción si el email no existe o si la contraseña es incorrecta:
 * así nadie puede averiguar qué emails tienen cuenta (spec 001, CA-2).
 */
public class CredencialesInvalidasException extends RuntimeException {

    public CredencialesInvalidasException() {
        super("Email o contraseña incorrectos");
    }
}

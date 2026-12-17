package com.blest.catalogo.dto;

/**
 * Una foto de una prenda. Las URLs públicas para mostrarla se suman en la T10,
 * junto con el resource handler que sirve los archivos.
 */
public record FotoResponse(Long id, String clave, int orden) {
}

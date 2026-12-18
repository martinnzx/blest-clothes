package com.blest.catalogo.publico;

import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

/**
 * Le enseña a Spring MVC a convertir ?orden=precio-asc en Orden.PRECIO_ASC. Spring Boot registra
 * solo los beans Converter. Sin esto, Spring buscaría el nombre exacto del enum ("PRECIO_ASC").
 * Un valor desconocido termina en 400 (MethodArgumentTypeMismatchException, que ya maneja
 * GlobalExceptionHandler a través de ResponseEntityExceptionHandler).
 */
@Component
public class OrdenConverter implements Converter<String, Orden> {

    @Override
    public Orden convert(String valor) {
        return Orden.desde(valor);
    }
}

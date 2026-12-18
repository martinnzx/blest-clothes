package com.blest.catalogo.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Los datos de una prenda, para crearla o editarla (CA-9 a CA-11). Variantes y fotos van aparte.
 *
 * El precio llega como BigDecimal y no como Integer a propósito: con Integer, Jackson convierte
 * 1500.5 en 1500 sin avisar. Así, un precio con decimales se rechaza con el campo marcado (CA-10).
 * integer = 9 lo deja por debajo de 1.000 millones, que entra en un int.
 */
public record PrendaRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre puede tener hasta 100 caracteres")
        String nombre,

        @Size(max = 2000, message = "La descripción puede tener hasta 2000 caracteres")
        String descripcion,

        @NotNull(message = "El precio es obligatorio")
        @Positive(message = "El precio tiene que ser mayor que 0")
        @Digits(integer = 9, fraction = 0, message = "El precio tiene que ser un número entero")
        BigDecimal precio,

        @NotNull(message = "La categoría es obligatoria")
        Long categoriaId) {
}

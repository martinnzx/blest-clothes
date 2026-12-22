package com.blest.catalogo.service;

/**
 * Consulta si una variante o alguna variante de una prenda ya participó en una venta.
 * La interfaz vive en catalogo y la implementa ventas para que catalogo no dependa de ventas
 * (CA-23, CA-24, RN-7).
 */
public interface VariantesVendidas {

    /** True si la variante aparece en alguna venta (incluidas las anuladas). */
    boolean seVendio(Long varianteId);

    /** True si alguna variante de la prenda aparece en alguna venta (incluidas las anuladas). */
    boolean seVendioAlguna(Long prendaId);
}

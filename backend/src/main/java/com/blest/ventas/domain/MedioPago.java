package com.blest.ventas.domain;

/**
 * Medio de pago opcional de una venta (CA-12).
 * Se guarda como texto en la columna medio_pago (migración V4).
 */
public enum MedioPago {
    EFECTIVO,
    TRANSFERENCIA
}

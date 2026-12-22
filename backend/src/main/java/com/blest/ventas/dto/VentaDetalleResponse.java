package com.blest.ventas.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import com.blest.ventas.domain.DetalleVenta;
import com.blest.ventas.domain.MedioPago;
import com.blest.ventas.domain.Venta;

/**
 * El detalle completo de una venta, con las líneas tal como estaban cuando se cargó (CA-18, CA-19).
 */
public record VentaDetalleResponse(
        Long id,
        LocalDate fecha,
        Instant creadoEn,
        long subtotal,
        long total,
        MedioPago medioPago,
        Instant anuladaEn,
        List<Linea> lineas) {

    public record Linea(
            Long prendaId,
            String prenda,
            String talle,
            String color,
            int precioUnitario,
            int cantidad) {

        public static Linea de(DetalleVenta detalle) {
            return new Linea(
                    detalle.getVariante().getPrenda().getId(),
                    detalle.getPrendaNombre(),
                    detalle.getTalleNombre(),
                    detalle.getColorNombre(),
                    detalle.getPrecioUnitario(),
                    detalle.getCantidad());
        }
    }

    public static VentaDetalleResponse de(Venta venta) {
        List<Linea> lineas = venta.getDetalles().stream()
                .map(Linea::de)
                .toList();
        return new VentaDetalleResponse(
                venta.getId(),
                venta.getFecha(),
                venta.getCreadoEn(),
                venta.getSubtotal(),
                venta.getTotal(),
                venta.getMedioPago(),
                venta.getAnuladaEn(),
                lineas);
    }
}

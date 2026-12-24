package com.blest.ventas.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.blest.catalogo.foto.FotoUrls;
import com.blest.ventas.domain.DetalleVenta;
import com.blest.ventas.domain.MedioPago;
import com.blest.ventas.domain.Venta;

/**
 * El detalle completo de una venta, con las líneas tal como estaban cuando se cargó (CA-18, CA-19).
 * La foto es la excepción: es la principal que la prenda tiene hoy (CA-49 del rediseño visual).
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
            int cantidad,
            String portadaUrl) {

        static Linea de(DetalleVenta detalle, Map<Long, String> portadas) {
            Long prendaId = detalle.getVariante().getPrenda().getId();
            String clave = portadas.get(prendaId);
            return new Linea(
                    prendaId,
                    detalle.getPrendaNombre(),
                    detalle.getTalleNombre(),
                    detalle.getColorNombre(),
                    detalle.getPrecioUnitario(),
                    detalle.getCantidad(),
                    clave == null ? null : FotoUrls.urlMiniatura(clave));
        }
    }

    /** @param portadas la clave de la foto principal de cada prenda, por id. Las que no tienen fotos no están */
    public static VentaDetalleResponse de(Venta venta, Map<Long, String> portadas) {
        List<Linea> lineas = venta.getDetalles().stream()
                .map(detalle -> Linea.de(detalle, portadas))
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

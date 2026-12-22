package com.blest.ventas.domain;

import com.blest.catalogo.domain.Variante;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Una línea de una venta: una fila de la tabla detalle_venta (migración V4).
 * Copia el nombre de la prenda, talle, color y precio unitario del momento en que se carga,
 * así el historial no cambia si después se edita la prenda (CA-19). Mantiene la referencia a
 * la variante para devolver el stock si la venta se anula.
 */
@Entity
@Table(name = "detalle_venta")
public class DetalleVenta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "venta_id")
    private Venta venta;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "variante_id")
    private Variante variante;

    @Column(name = "prenda_nombre", nullable = false, length = 100)
    private String prendaNombre;

    @Column(name = "talle_nombre", nullable = false, length = 20)
    private String talleNombre;

    @Column(name = "color_nombre", nullable = false, length = 30)
    private String colorNombre;

    @Column(name = "precio_unitario", nullable = false)
    private int precioUnitario;

    @Column(nullable = false)
    private int cantidad;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected DetalleVenta() {
    }

    /** Se engancha a su venta con {@link Venta#agregarDetalle}. */
    public DetalleVenta(Variante variante, int cantidad) {
        this.variante = variante;
        this.prendaNombre = variante.getPrenda().getNombre();
        this.talleNombre = variante.getTalle().getNombre();
        this.colorNombre = variante.getColor().getNombre();
        this.precioUnitario = variante.getPrenda().getPrecio();
        this.cantidad = cantidad;
    }

    /** Solo lo usa {@link Venta#agregarDetalle}, por eso no es público. */
    void asignarVenta(Venta venta) {
        this.venta = venta;
    }

    public Long getId() {
        return id;
    }

    public Venta getVenta() {
        return venta;
    }

    public Variante getVariante() {
        return variante;
    }

    public String getPrendaNombre() {
        return prendaNombre;
    }

    public String getTalleNombre() {
        return talleNombre;
    }

    public String getColorNombre() {
        return colorNombre;
    }

    public int getPrecioUnitario() {
        return precioUnitario;
    }

    public int getCantidad() {
        return cantidad;
    }
}

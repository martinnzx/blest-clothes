package com.blest.ventas.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Cabecera de una venta registrada en el panel admin: una fila de la tabla venta (migración V4).
 * Es la dueña de sus detalles (cascade ALL) y nunca se edita ni se borra: solo se puede anular (RN-4).
 */
@Entity
@Table(name = "venta")
public class Venta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, updatable = false)
    private UUID clave;

    @Column(nullable = false, updatable = false)
    private LocalDate fecha;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    @Column(nullable = false, updatable = false)
    private long subtotal;

    @Column(nullable = false, updatable = false)
    private long total;

    @Enumerated(EnumType.STRING)
    @Column(name = "medio_pago", length = 20, updatable = false)
    private MedioPago medioPago;

    @Column(name = "anulada_en")
    private Instant anuladaEn;

    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL)
    @OrderBy("id")
    private Set<DetalleVenta> detalles = new LinkedHashSet<>();

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Venta() {
    }

    public Venta(UUID clave, LocalDate fecha, Instant creadoEn, long subtotal, long total, MedioPago medioPago) {
        this.clave = clave;
        this.fecha = fecha;
        this.creadoEn = creadoEn;
        this.subtotal = subtotal;
        this.total = total;
        this.medioPago = medioPago;
    }

    public void agregarDetalle(DetalleVenta detalle) {
        detalles.add(detalle);
        detalle.asignarVenta(this);
    }

    public boolean isAnulada() {
        return anuladaEn != null;
    }

    public void anular(Instant ahora) {
        if (isAnulada()) {
            throw new IllegalStateException("La venta ya está anulada");
        }
        this.anuladaEn = ahora;
    }

    public Long getId() {
        return id;
    }

    public UUID getClave() {
        return clave;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public long getSubtotal() {
        return subtotal;
    }

    public long getTotal() {
        return total;
    }

    public MedioPago getMedioPago() {
        return medioPago;
    }

    public Instant getAnuladaEn() {
        return anuladaEn;
    }

    /** De solo lectura: para agregar líneas, usar {@link #agregarDetalle}. */
    public Set<DetalleVenta> getDetalles() {
        return Collections.unmodifiableSet(detalles);
    }

    /** Las prendas de la venta, sin repetir: dos líneas pueden ser de la misma prenda. */
    public Set<Long> idsDePrendas() {
        return detalles.stream()
                .map(detalle -> detalle.getVariante().getPrenda().getId())
                .collect(Collectors.toSet());
    }
}

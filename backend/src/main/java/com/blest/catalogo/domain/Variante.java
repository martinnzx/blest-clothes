package com.blest.catalogo.domain;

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
 * Una combinación talle + color de una prenda, con su stock: una fila de la tabla variante (V2).
 * La combinación no se repite dentro de una prenda (RN-4): lo controla el service y la base (ux_variante).
 *
 * No redefine equals/hashCode: dentro de una misma transacción Hibernate da una sola instancia
 * por fila, así que la igualdad por referencia alcanza para el Set de la prenda.
 */
@Entity
@Table(name = "variante")
public class Variante {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** El lado "dueño" de la relación: acá está la clave foránea prenda_id. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prenda_id")
    private Prenda prenda;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "talle_id")
    private Talle talle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "color_id")
    private Color color;

    @Column(nullable = false)
    private int stock; // ≥ 0 siempre (RN-1)

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Variante() {
    }

    /** Se engancha a su prenda con {@link Prenda#agregarVariante}. */
    public Variante(Talle talle, Color color, int stock) {
        this.talle = talle;
        this.color = color;
        this.stock = stock;
    }

    public void cambiarStock(int stock) {
        this.stock = stock;
    }

    /** Descuenta stock al registrar una venta. Nunca deja el stock negativo (RN-1). */
    public void descontar(int cantidad) {
        if (cantidad <= 0) {
            throw new IllegalArgumentException("La cantidad a descontar debe ser mayor que 0");
        }
        if (cantidad > stock) {
            throw new IllegalStateException("No alcanza el stock: quedan " + stock + " y se pidieron " + cantidad);
        }
        this.stock -= cantidad;
    }

    /** Devuelve stock al anular una venta. */
    public void reponer(int cantidad) {
        if (cantidad <= 0) {
            throw new IllegalArgumentException("La cantidad a reponer debe ser mayor que 0");
        }
        this.stock += cantidad;
    }

    /** Solo lo usan los métodos ayudantes de Prenda, por eso no es público. */
    void asignarPrenda(Prenda prenda) {
        this.prenda = prenda;
    }

    public Long getId() {
        return id;
    }

    public Prenda getPrenda() {
        return prenda;
    }

    public Talle getTalle() {
        return talle;
    }

    public Color getColor() {
        return color;
    }

    public int getStock() {
        return stock;
    }
}

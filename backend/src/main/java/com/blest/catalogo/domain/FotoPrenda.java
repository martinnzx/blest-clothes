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
 * Una foto de una prenda: una fila de la tabla foto_prenda (V2). El archivo vive en FotoStorage;
 * acá solo se guarda su clave (el UUID) y su lugar en la lista. La de orden más bajo es la portada.
 *
 * Igual que Variante, no redefine equals/hashCode (ver la nota ahí).
 */
@Entity
@Table(name = "foto_prenda")
public class FotoPrenda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prenda_id")
    private Prenda prenda;

    @Column(nullable = false, unique = true, length = 64)
    private String clave;

    @Column(nullable = false)
    private int orden;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected FotoPrenda() {
    }

    /** Se engancha a su prenda con {@link Prenda#agregarFoto}. */
    public FotoPrenda(String clave, int orden) {
        this.clave = clave;
        this.orden = orden;
    }

    public void cambiarOrden(int orden) {
        this.orden = orden;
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

    public String getClave() {
        return clave;
    }

    public int getOrden() {
        return orden;
    }
}

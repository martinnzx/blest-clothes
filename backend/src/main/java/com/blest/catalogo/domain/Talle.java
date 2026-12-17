package com.blest.catalogo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Un talle disponible (S, M, 38...): una fila de la tabla talle (migración V2).
 * El orden sirve para mostrarlos como se esperan (S < M < L) y no alfabéticamente.
 */
@Entity
@Table(name = "talle")
public class Talle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String nombre;

    @Column(nullable = false)
    private int orden;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Talle() {
    }

    public Talle(String nombre, int orden) {
        this.nombre = nombre;
        this.orden = orden;
    }

    public void renombrar(String nombre) {
        this.nombre = nombre;
    }

    public void cambiarOrden(int orden) {
        this.orden = orden;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public int getOrden() {
        return orden;
    }
}

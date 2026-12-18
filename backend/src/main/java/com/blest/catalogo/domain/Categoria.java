package com.blest.catalogo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Un tipo de prenda (Tops, Jeans, Vestidos...): una fila de la tabla categoria (migración V2).
 * El nombre es único sin importar mayúsculas: lo controla el service y, por las dudas, la base.
 */
@Entity
@Table(name = "categoria")
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String nombre;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Categoria() {
    }

    public Categoria(String nombre) {
        this.nombre = nombre;
    }

    /** Las prendas apuntan al id, así que el nombre nuevo se ve en todas ellas (CA-3). */
    public void renombrar(String nombre) {
        this.nombre = nombre;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }
}

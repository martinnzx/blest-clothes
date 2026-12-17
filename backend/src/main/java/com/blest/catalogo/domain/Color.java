package com.blest.catalogo.domain;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Un color disponible, con su muestra: una fila de la tabla color (migración V2).
 */
@Entity
@Table(name = "color")
public class Color {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String nombre;

    /**
     * La muestra en formato #RRGGBB. La columna es CHAR(7), no VARCHAR: @JdbcTypeCode se lo dice
     * a Hibernate, si no el ddl-auto: validate se queja de que los tipos no coinciden.
     */
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(nullable = false, length = 7)
    private String hex;

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Color() {
    }

    public Color(String nombre, String hex) {
        this.nombre = nombre;
        this.hex = hex;
    }

    public void editar(String nombre, String hex) {
        this.nombre = nombre;
        this.hex = hex;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getHex() {
        return hex;
    }
}

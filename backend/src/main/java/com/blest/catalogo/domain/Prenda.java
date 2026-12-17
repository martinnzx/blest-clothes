package com.blest.catalogo.domain;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Lo que se vende y se muestra en el catálogo: una fila de la tabla prenda (migración V2).
 * Es la "dueña" de sus variantes y sus fotos: se guardan y se borran con ella.
 *
 * Variantes y fotos van en un Set y no en un List: Hibernate no puede traer dos List en la misma
 * consulta (MultipleBagFetchException), y el detalle trae las dos juntas (PrendaRepository).
 * Con @OrderBy, Hibernate usa un LinkedHashSet, así que el orden se mantiene.
 */
@Entity
@Table(name = "prenda")
public class Prenda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(length = 2000)
    private String descripcion;

    @Column(nullable = false)
    private int precio; // pesos enteros, sin centavos (RN-2)

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id")
    private Categoria categoria;

    @Column(nullable = false)
    private boolean activa;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn;

    /**
     * mappedBy: la clave foránea está del lado de Variante (variante.prenda_id).
     * cascade ALL: guardar o borrar la prenda guarda o borra sus variantes.
     * orphanRemoval: una variante que se saca de este Set se borra de la base.
     */
    @OneToMany(mappedBy = "prenda", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private Set<Variante> variantes = new LinkedHashSet<>();

    /** Igual que las variantes. Ordenadas por "orden": la primera es la portada (RN-7). */
    @OneToMany(mappedBy = "prenda", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orden")
    private Set<FotoPrenda> fotos = new LinkedHashSet<>();

    /** JPA necesita un constructor sin argumentos; protected para que no se use desde afuera. */
    protected Prenda() {
    }

    /**
     * Una prenda nueva nace inactiva (RN-5).
     *
     * @param ahora la hora del Clock del service, así los tests pueden controlarla
     */
    public Prenda(String nombre, String descripcion, int precio, Categoria categoria, Instant ahora) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = precio;
        this.categoria = categoria;
        this.activa = false;
        this.creadoEn = ahora;
        this.actualizadoEn = ahora;
    }

    public void editar(String nombre, String descripcion, int precio, Categoria categoria, Instant ahora) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = precio;
        this.categoria = categoria;
        this.actualizadoEn = ahora;
    }

    /**
     * Activa o desactiva la prenda. Las reglas (para activarla hace falta 1 foto y 1 variante) las
     * controla PrendaService; desactivarla conserva todo: datos, variantes y fotos (CA-26).
     */
    public void cambiarActiva(boolean activa, Instant ahora) {
        this.activa = activa;
        this.actualizadoEn = ahora;
    }

    /**
     * Cambiar una variante o una foto también es modificar la prenda: el listado muestra primero
     * las modificadas más recientemente (CA-28).
     */
    public void registrarCambio(Instant ahora) {
        this.actualizadoEn = ahora;
    }

    // ---- Métodos ayudantes: mantienen los dos lados de la relación sincronizados ----
    // La base solo mira variante.prenda_id (el lado "dueño"), pero en memoria también está el Set
    // de la prenda. Si se cambia uno solo, Java y la base quedan diciendo cosas distintas.

    public void agregarVariante(Variante variante) {
        variantes.add(variante);
        variante.asignarPrenda(this);
    }

    /** Sacarla del Set alcanza para que se borre de la base (orphanRemoval). */
    public void quitarVariante(Variante variante) {
        variantes.remove(variante);
        variante.asignarPrenda(null);
    }

    public void agregarFoto(FotoPrenda foto) {
        fotos.add(foto);
        foto.asignarPrenda(this);
    }

    public void quitarFoto(FotoPrenda foto) {
        fotos.remove(foto);
        foto.asignarPrenda(null);
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public int getPrecio() {
        return precio;
    }

    public Categoria getCategoria() {
        return categoria;
    }

    public boolean isActiva() {
        return activa;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    /** De solo lectura: para agregar o quitar, usar los métodos ayudantes. */
    public Set<Variante> getVariantes() {
        return Collections.unmodifiableSet(variantes);
    }

    /** De solo lectura y en orden: la primera es la portada. */
    public Set<FotoPrenda> getFotos() {
        return Collections.unmodifiableSet(fotos);
    }
}

package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Categoria;

/**
 * Acceso a la tabla categoria.
 */
public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    /** ¿Ya hay una categoría con este nombre, sin importar mayúsculas? Para dar el mensaje de CA-2. */
    boolean existsByNombreIgnoreCase(String nombre);

    /** Lo mismo, pero sin contar a la categoría que se está renombrando ("tops" → "Tops" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /**
     * Todas las categorías con su cantidad de prendas, en una sola consulta (CA-1).
     * LEFT JOIN para que también salgan las que no tienen ninguna (con 0).
     * Es JPQL: habla de entidades (Categoria, Prenda) y no de tablas, y Hibernate la revisa al arrancar.
     * Los alias (AS id, AS nombre...) tienen que coincidir con los getters de la proyección.
     */
    @Query("""
            SELECT c.id AS id, c.nombre AS nombre, count(p) AS cantidadPrendas
            FROM Categoria c
            LEFT JOIN Prenda p ON p.categoria = c
            GROUP BY c.id, c.nombre
            ORDER BY lower(c.nombre)
            """)
    List<CategoriaConCantidad> listarConCantidadDePrendas();

    /** Cuántas prendas usan esta categoría: si es más de 0, no se puede borrar (CA-4). */
    @Query("SELECT count(p) FROM Prenda p WHERE p.categoria.id = :id")
    long contarPrendas(Long id);

    /**
     * Proyección: Spring Data arma un objeto con estos getters a partir de cada fila de la consulta.
     * Solo trae las columnas que se piden, no la entidad completa.
     */
    interface CategoriaConCantidad {
        Long getId();

        String getNombre();

        long getCantidadPrendas();
    }
}

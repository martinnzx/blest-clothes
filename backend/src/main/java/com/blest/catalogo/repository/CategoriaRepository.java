package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Categoria;

/**
 * Acceso a la tabla categoria.
 *
 * Las dos consultas que cuentan prendas son SQL nativo porque la entidad Prenda todavía no existe
 * (llega en la T06). Cuando exista, se pueden pasar a JPQL.
 */
public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    /** ¿Ya hay una categoría con este nombre, sin importar mayúsculas? Para dar el mensaje de CA-2. */
    boolean existsByNombreIgnoreCase(String nombre);

    /** Lo mismo, pero sin contar a la categoría que se está renombrando ("tops" → "Tops" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /**
     * Todas las categorías con su cantidad de prendas, en una sola consulta (CA-1).
     * LEFT JOIN para que también salgan las que no tienen ninguna (con 0).
     * Los alias van entre comillas para que Postgres respete las mayúsculas y coincidan con la proyección.
     */
    @Query(value = """
            SELECT c.id AS "id", c.nombre AS "nombre", count(p.id) AS "cantidadPrendas"
            FROM categoria c
            LEFT JOIN prenda p ON p.categoria_id = c.id
            GROUP BY c.id, c.nombre
            ORDER BY lower(c.nombre)
            """, nativeQuery = true)
    List<CategoriaConCantidad> listarConCantidadDePrendas();

    /** Cuántas prendas usan esta categoría: si es más de 0, no se puede borrar (CA-4). */
    @Query(value = "SELECT count(*) FROM prenda WHERE categoria_id = :id", nativeQuery = true)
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

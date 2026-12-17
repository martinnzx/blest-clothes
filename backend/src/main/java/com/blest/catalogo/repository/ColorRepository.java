package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Color;

/**
 * Acceso a la tabla color.
 *
 * Las consultas que cuentan variantes son SQL nativo porque la entidad Variante todavía no existe
 * (llega en la T06), igual que en CategoriaRepository.
 */
public interface ColorRepository extends JpaRepository<Color, Long> {

    boolean existsByNombreIgnoreCase(String nombre);

    /** Sin contar al color que se está editando ("negro" → "Negro" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /** Todos los colores, por nombre, con la cantidad de variantes que los usan. */
    @Query(value = """
            SELECT c.id AS "id", c.nombre AS "nombre", c.hex AS "hex", count(v.id) AS "cantidadVariantes"
            FROM color c
            LEFT JOIN variante v ON v.color_id = c.id
            GROUP BY c.id, c.nombre, c.hex
            ORDER BY lower(c.nombre)
            """, nativeQuery = true)
    List<ColorConCantidad> listarConCantidadDeVariantes();

    /** Cuántas variantes usan este color: si es más de 0, no se puede borrar (CA-8). */
    @Query(value = "SELECT count(*) FROM variante WHERE color_id = :id", nativeQuery = true)
    long contarVariantes(Long id);

    /** Proyección: Spring Data arma un objeto con estos getters a partir de cada fila. */
    interface ColorConCantidad {
        Long getId();

        String getNombre();

        String getHex();

        long getCantidadVariantes();
    }
}

package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Color;

/**
 * Acceso a la tabla color.
 */
public interface ColorRepository extends JpaRepository<Color, Long> {

    boolean existsByNombreIgnoreCase(String nombre);

    /** Sin contar al color que se está editando ("negro" → "Negro" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /** Todos los colores, por nombre, con la cantidad de variantes que los usan. */
    @Query("""
            SELECT c.id AS id, c.nombre AS nombre, c.hex AS hex, count(v) AS cantidadVariantes
            FROM Color c
            LEFT JOIN Variante v ON v.color = c
            GROUP BY c.id, c.nombre, c.hex
            ORDER BY lower(c.nombre)
            """)
    List<ColorConCantidad> listarConCantidadDeVariantes();

    /** Cuántas variantes usan este color: si es más de 0, no se puede borrar (CA-8). */
    @Query("SELECT count(v) FROM Variante v WHERE v.color.id = :id")
    long contarVariantes(Long id);

    /** Lo mismo que en TalleRepository, para los colores, por nombre (CA-7, RN-5). */
    @Query("""
            SELECT c FROM Color c
            WHERE EXISTS (SELECT 1 FROM Variante v
                          WHERE v.color = c AND v.stock > 0 AND v.prenda.activa = true)
            ORDER BY lower(c.nombre)
            """)
    List<Color> listarConStockEnPrendasActivas();

    /** Proyección: Spring Data arma un objeto con estos getters a partir de cada fila. */
    interface ColorConCantidad {
        Long getId();

        String getNombre();

        String getHex();

        long getCantidadVariantes();
    }
}

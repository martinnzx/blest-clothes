package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Talle;

/**
 * Acceso a la tabla talle.
 */
public interface TalleRepository extends JpaRepository<Talle, Long> {

    boolean existsByNombreIgnoreCase(String nombre);

    /** Sin contar al talle que se está renombrando ("m" → "M" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /** Todos, en su orden. Para reordenar. */
    List<Talle> findAllByOrderByOrdenAsc();

    /** El orden más alto que hay (0 si no hay talles): un talle nuevo va al final. */
    @Query("SELECT coalesce(max(t.orden), 0) FROM Talle t")
    int maxOrden();

    /** Todos los talles, en su orden, con la cantidad de variantes que los usan (CA-5). */
    @Query("""
            SELECT t.id AS id, t.nombre AS nombre, t.orden AS orden, count(v) AS cantidadVariantes
            FROM Talle t
            LEFT JOIN Variante v ON v.talle = t
            GROUP BY t.id, t.nombre, t.orden
            ORDER BY t.orden, t.id
            """)
    List<TalleConCantidad> listarConCantidadDeVariantes();

    /** Cuántas variantes usan este talle: si es más de 0, no se puede borrar (CA-6). */
    @Query("SELECT count(v) FROM Variante v WHERE v.talle.id = :id")
    long contarVariantes(Long id);

    /**
     * Los talles que tiene alguna variante con stock de una prenda activa, en su orden: el panel de
     * filtros del catálogo público (CA-7, RN-5). Un talle agotado en todo el catálogo no se ofrece.
     */
    @Query("""
            SELECT t FROM Talle t
            WHERE EXISTS (SELECT 1 FROM Variante v
                          WHERE v.talle = t AND v.stock > 0 AND v.prenda.activa = true)
            ORDER BY t.orden, t.id
            """)
    List<Talle> listarConStockEnPrendasActivas();

    /** Proyección: Spring Data arma un objeto con estos getters a partir de cada fila. */
    interface TalleConCantidad {
        Long getId();

        String getNombre();

        int getOrden();

        long getCantidadVariantes();
    }
}

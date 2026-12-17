package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Talle;

/**
 * Acceso a la tabla talle.
 *
 * Las consultas que cuentan variantes son SQL nativo porque la entidad Variante todavía no existe
 * (llega en la T06), igual que en CategoriaRepository.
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
    @Query(value = """
            SELECT t.id AS "id", t.nombre AS "nombre", t.orden AS "orden", count(v.id) AS "cantidadVariantes"
            FROM talle t
            LEFT JOIN variante v ON v.talle_id = t.id
            GROUP BY t.id, t.nombre, t.orden
            ORDER BY t.orden, t.id
            """, nativeQuery = true)
    List<TalleConCantidad> listarConCantidadDeVariantes();

    /** Cuántas variantes usan este talle: si es más de 0, no se puede borrar (CA-6). */
    @Query(value = "SELECT count(*) FROM variante WHERE talle_id = :id", nativeQuery = true)
    long contarVariantes(Long id);

    /** Proyección: Spring Data arma un objeto con estos getters a partir de cada fila. */
    interface TalleConCantidad {
        Long getId();

        String getNombre();

        int getOrden();

        long getCantidadVariantes();
    }
}

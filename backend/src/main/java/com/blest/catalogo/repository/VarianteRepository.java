package com.blest.catalogo.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Variante;

/**
 * Acceso directo a la tabla variante para operaciones que trabajan con variantes por id
 * (por ejemplo, registrar o anular una venta).
 */
public interface VarianteRepository extends JpaRepository<Variante, Long> {

    /**
     * Devuelve solo los ids de prenda de las variantes dadas, sin repetir y en orden ascendente.
     * Se usa antes de bloquear las prendas en orden fijo (evita deadlocks) y sin cargar entidades
     * en la memoria de Hibernate antes del bloqueo.
     */
    @Query("""
            SELECT DISTINCT v.prenda.id
            FROM Variante v
            WHERE v.id IN :varianteIds
            ORDER BY v.prenda.id ASC
            """)
    List<Long> buscarPrendaIds(Collection<Long> varianteIds);

    /** Trae las variantes con su prenda, talle y color en una sola consulta. */
    @EntityGraph(attributePaths = { "prenda", "talle", "color" })
    List<Variante> findAllByIdIn(Collection<Long> ids);

    /**
     * Variantes de prendas activas con stock menor o igual al máximo dado, ordenadas por nombre
     * de prenda, talle y color. Trae prenda, talle y color en una sola consulta (sin N+1).
     */
    @EntityGraph(attributePaths = { "prenda", "talle", "color" })
    @Query("""
            SELECT v FROM Variante v
            WHERE v.prenda.activa = true AND v.stock <= :maximo
            ORDER BY lower(v.prenda.nombre), v.prenda.id, v.talle.orden, lower(v.color.nombre), v.id
            """)
    List<Variante> buscarConStockHasta(int maximo);
}

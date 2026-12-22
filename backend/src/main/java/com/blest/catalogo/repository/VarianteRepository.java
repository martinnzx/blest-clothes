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
}

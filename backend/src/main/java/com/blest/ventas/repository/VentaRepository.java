package com.blest.ventas.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.ventas.domain.Venta;

/**
 * Acceso a la tabla venta.
 */
public interface VentaRepository extends JpaRepository<Venta, Long> {

    /** Busca una venta por su clave de idempotencia junto con sus detalles. */
    @EntityGraph(attributePaths = "detalles")
    Optional<Venta> findByClave(UUID clave);

    /**
     * Trae una venta con sus detalles en una consulta.
     * No trae las variantes en el @EntityGraph para que, al anular, no queden cargadas en memoria
     * con stock viejo antes de bloquear las prendas.
     */
    @EntityGraph(attributePaths = "detalles")
    @Query("SELECT v FROM Venta v WHERE v.id = :id")
    Optional<Venta> findDetalleById(Long id);
}

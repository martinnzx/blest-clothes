package com.blest.ventas.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.ventas.domain.Venta;
import com.blest.ventas.dto.ResumenVentasResponse;

/**
 * Acceso a la tabla venta.
 */
public interface VentaRepository extends JpaRepository<Venta, Long> {

    /** Busca una venta por su clave de idempotencia junto con sus detalles. */
    @EntityGraph(attributePaths = "detalles")
    Optional<Venta> findByClave(UUID clave);

    /** Bloquea la fila de la venta hasta el fin de la transacción (evita doble anulación concurrente). */
    @Query(value = "SELECT id FROM venta WHERE id = :id FOR UPDATE", nativeQuery = true)
    Optional<Long> bloquear(Long id);

    /**
     * Trae una venta con sus detalles en una consulta.
     * No trae las variantes en el @EntityGraph para que, al anular, no queden cargadas en memoria
     * con stock viejo antes de bloquear las prendas.
     */
    @EntityGraph(attributePaths = "detalles")
    @Query("SELECT v FROM Venta v WHERE v.id = :id")
    Optional<Venta> findDetalleById(Long id);

    /** True si la variante aparece en alguna venta, incluidas las anuladas (CA-24, RN-7). */
    boolean existsByDetallesVarianteId(Long varianteId);

    /** True si alguna variante de la prenda aparece en alguna venta, incluidas las anuladas (CA-23, RN-7). */
    boolean existsByDetallesVariantePrendaId(Long prendaId);

    /**
     * Trae una venta con sus detalles y la prenda de cada variante en una sola consulta,
     * solo para lectura del detalle (sin N+1 al armar prendaId).
     */
    @EntityGraph(attributePaths = { "detalles", "detalles.variante", "detalles.variante.prenda" })
    @Query("SELECT v FROM Venta v WHERE v.id = :id")
    Optional<Venta> findDetalleConVariantesById(Long id);

    /** Página de ventas desde una fecha (inclusive). El orden fijo se aplica en el service. */
    Page<Venta> findByFechaGreaterThanEqual(LocalDate desde, Pageable pageable);

    /** Suma las unidades vendidas de cada venta de la página en una sola consulta (sin N+1). */
    @Query("""
            SELECT d.venta.id AS ventaId, SUM(d.cantidad) AS unidades
            FROM DetalleVenta d
            WHERE d.venta.id IN :ids
            GROUP BY d.venta.id
            """)
    List<UnidadesDeVenta> sumarUnidades(Collection<Long> ids);

    /** Cantidad y total cobrado de las ventas no anuladas desde una fecha (0 si no hay ventas). */
    @Query("""
            SELECT new com.blest.ventas.dto.ResumenVentasResponse(
                COUNT(v),
                COALESCE(SUM(v.total), 0L)
            )
            FROM Venta v
            WHERE v.fecha >= :desde AND v.anuladaEn IS NULL
            """)
    ResumenVentasResponse resumirDesde(LocalDate desde);

    /**
     * Prendas más vendidas desde una fecha (inclusive), sumando unidades de ventas no anuladas,
     * agrupadas por prenda actual y acotadas por límite en la base.
     */
    @Query("""
            SELECT p.id AS prendaId, p.nombre AS nombre, p.activa AS activa, SUM(d.cantidad) AS unidades
            FROM DetalleVenta d JOIN d.venta ve JOIN d.variante va JOIN va.prenda p
            WHERE ve.fecha >= :desde AND ve.anuladaEn IS NULL
            GROUP BY p.id, p.nombre, p.activa
            ORDER BY SUM(d.cantidad) DESC, lower(p.nombre), p.id
            """)
    List<PrendaMasVendida> buscarMasVendidas(LocalDate desde, Limit limite);

    interface UnidadesDeVenta {
        Long getVentaId();

        long getUnidades();
    }

    interface PrendaMasVendida {
        Long getPrendaId();

        String getNombre();

        boolean isActiva();

        long getUnidades();
    }
}

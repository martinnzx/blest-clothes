package com.blest.catalogo.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Prenda;

/**
 * Acceso a la tabla prenda. JpaSpecificationExecutor suma findAll(Specification, ...) para los filtros
 * combinables del listado (PrendaSpecs).
 */
public interface PrendaRepository extends JpaRepository<Prenda, Long>, JpaSpecificationExecutor<Prenda> {

    /**
     * El detalle de una prenda, con todo lo que muestra la pantalla de edición, en UNA consulta.
     * Las relaciones son LAZY, así que sin el @EntityGraph cada una sería una consulta aparte
     * (la categoría, las variantes, el talle y el color de cada variante, las fotos): el problema N+1.
     * El @EntityGraph le dice a Hibernate que haga JOIN de todo eso en esta consulta.
     */
    @EntityGraph(attributePaths = { "categoria", "variantes", "variantes.talle", "variantes.color", "fotos" })
    @Query("SELECT p FROM Prenda p WHERE p.id = :id")
    Optional<Prenda> findDetalleById(Long id);

    /**
     * Una página del listado (CA-28), con la categoría en la misma consulta (para la tarjeta).
     * Se redeclara solo para sumarle el @EntityGraph. Las variantes y las fotos NO se traen acá: con
     * colecciones en el JOIN, Hibernate no puede paginar en la base. Van en las dos consultas de abajo.
     */
    @Override
    @EntityGraph(attributePaths = "categoria")
    Page<Prenda> findAll(Specification<Prenda> spec, Pageable pageable);

    /** El stock total de cada prenda de la página, en una sola consulta (sin variantes, no aparece). */
    @Query("""
            SELECT v.prenda.id AS prendaId, sum(v.stock) AS stock
            FROM Variante v
            WHERE v.prenda.id IN :ids
            GROUP BY v.prenda.id
            """)
    List<StockDePrenda> sumarStock(Collection<Long> ids);

    /** La portada (la foto de orden más bajo) de cada prenda de la página, en una sola consulta. */
    @Query("""
            SELECT f.prenda.id AS prendaId, f.clave AS clave
            FROM FotoPrenda f
            WHERE f.prenda.id IN :ids
              AND f.orden = (SELECT min(f2.orden) FROM FotoPrenda f2 WHERE f2.prenda = f.prenda)
            """)
    List<PortadaDePrenda> buscarPortadas(Collection<Long> ids);

    interface StockDePrenda {
        Long getPrendaId();

        long getStock();
    }

    interface PortadaDePrenda {
        Long getPrendaId();

        String getClave();
    }
}

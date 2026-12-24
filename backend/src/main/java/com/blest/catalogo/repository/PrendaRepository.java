package com.blest.catalogo.repository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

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
     * Bloquea la fila de la prenda hasta que termine la transacción (SELECT ... FOR UPDATE).
     * Si otro pedido quiere modificar la misma prenda a la vez, espera a que este termine.
     *
     * Hace falta porque las reglas se revisan leyendo primero ("¿tiene menos de 8 fotos?", "¿es la última
     * variante?") y escribiendo después: sin el bloqueo, dos pedidos simultáneos (un doble toque, un
     * reintento del celular) leen lo mismo y los dos pasan la regla. Por ejemplo, dos fotos con el mismo
     * orden, o una prenda activa sin variantes.
     *
     * Va en una consulta aparte porque Postgres no deja usar FOR UPDATE en la consulta del detalle, que
     * tiene LEFT JOIN. Devuelve vacío si la prenda no existe (el 404 lo da después findDetalleById).
     */
    @Query(value = "SELECT id FROM prenda WHERE id = :id FOR UPDATE", nativeQuery = true)
    Optional<Long> bloquear(Long id);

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

    /**
     * La portada (la foto de orden más bajo) de cada prenda de la página, en una sola consulta.
     * Si dos fotos tuvieran el mismo orden, salen las dos (ordenadas por id) y el service se queda con la primera.
     */
    @Query("""
            SELECT f.prenda.id AS prendaId, f.clave AS clave
            FROM FotoPrenda f
            WHERE f.prenda.id IN :ids
              AND f.orden = (SELECT min(f2.orden) FROM FotoPrenda f2 WHERE f2.prenda = f.prenda)
            ORDER BY f.id
            """)
    List<PortadaDePrenda> buscarPortadas(Collection<Long> ids);

    /**
     * Lo mismo, como un mapa de id de prenda a clave de su foto. Las prendas sin fotos no aparecen.
     * Con una lista vacía no consulta nada.
     */
    default Map<Long, String> clavesDePortada(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return buscarPortadas(ids).stream().collect(Collectors.toMap(
                PortadaDePrenda::getPrendaId, PortadaDePrenda::getClave, (primera, otra) -> primera));
    }

    interface StockDePrenda {
        Long getPrendaId();

        long getStock();
    }

    interface PortadaDePrenda {
        Long getPrendaId();

        String getClave();
    }
}

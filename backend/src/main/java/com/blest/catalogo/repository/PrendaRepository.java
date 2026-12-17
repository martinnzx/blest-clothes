package com.blest.catalogo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Prenda;

/**
 * Acceso a la tabla prenda. Los filtros del listado (Specifications) llegan en la T12.
 */
public interface PrendaRepository extends JpaRepository<Prenda, Long> {

    /**
     * El detalle de una prenda, con todo lo que muestra la pantalla de edición, en UNA consulta.
     * Las relaciones son LAZY, así que sin el @EntityGraph cada una sería una consulta aparte
     * (la categoría, las variantes, el talle y el color de cada variante, las fotos): el problema N+1.
     * El @EntityGraph le dice a Hibernate que haga JOIN de todo eso en esta consulta.
     */
    @EntityGraph(attributePaths = { "categoria", "variantes", "variantes.talle", "variantes.color", "fotos" })
    @Query("SELECT p FROM Prenda p WHERE p.id = :id")
    Optional<Prenda> findDetalleById(Long id);
}

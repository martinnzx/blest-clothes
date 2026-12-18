package com.blest.catalogo.repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import jakarta.persistence.criteria.Expression;

import org.springframework.data.jpa.domain.Specification;

import com.blest.catalogo.domain.Prenda;

/**
 * Los filtros del listado de prendas (CA-29, CA-30) como Specifications: cada una es un pedazo de WHERE,
 * y se combinan solo las que llegaron. Así no hace falta una consulta por cada combinación de filtros.
 */
public final class PrendaSpecs {

    private PrendaSpecs() {
    }

    /**
     * Arma el filtro con lo que haya: cualquiera de los tres puede venir vacío (null).
     * Sin ningún filtro, trae todas.
     */
    public static Specification<Prenda> filtrar(String texto, Long categoriaId, Boolean activa) {
        List<Specification<Prenda>> filtros = new ArrayList<>();
        if (texto != null && !texto.isBlank()) {
            filtros.add(nombreContiene(texto));
        }
        if (categoriaId != null) {
            filtros.add(deCategoria(categoriaId));
        }
        if (activa != null) {
            filtros.add(activa(activa));
        }
        return Specification.allOf(filtros);
    }

    /**
     * El nombre contiene el texto, sin importar mayúsculas ni tildes: "camperon" encuentra "Camperón".
     * Arma: unaccent(lower(nombre)) LIKE unaccent(lower('%texto%')), con la extensión unaccent de la V2.
     */
    public static Specification<Prenda> nombreContiene(String texto) {
        String patron = "%" + escaparComodines(texto.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> {
            Expression<String> nombre = cb.function("unaccent", String.class, cb.lower(root.get("nombre")));
            Expression<String> buscado = cb.function("unaccent", String.class, cb.lower(cb.literal(patron)));
            return cb.like(nombre, buscado, '\\');
        };
    }

    public static Specification<Prenda> deCategoria(Long categoriaId) {
        return (root, query, cb) -> cb.equal(root.get("categoria").get("id"), categoriaId);
    }

    static Specification<Prenda> activa(boolean activa) {
        return (root, query, cb) -> cb.equal(root.get("activa"), activa);
    }

    /**
     * En un LIKE, "%" y "_" son comodines. Si alguien busca "50%", tiene que buscar ese texto tal cual,
     * no "50 y cualquier cosa". Por eso se escapan con "\" (el carácter de escape que usa el LIKE de arriba).
     */
    private static String escaparComodines(String texto) {
        return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}

package com.blest.catalogo.publico;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

import org.springframework.data.jpa.domain.Specification;

import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.repository.PrendaSpecs;

/**
 * Los filtros del catálogo público como Specifications (plan 003). Reusa la búsqueda y la categoría
 * del admin (PrendaSpecs) y suma lo propio: solo activas y "con stock en estos talles y colores".
 */
public final class CatalogoSpecs {

    private CatalogoSpecs() {
    }

    /**
     * Arma el filtro con lo que haya. Siempre solo activas (RN-1); el resto puede venir vacío.
     *
     * @param talleIds varios talles se combinan con "o" (M o L); vacío = sin filtro
     * @param colorIds varios colores se combinan con "o"; vacío = sin filtro
     */
    public static Specification<Prenda> filtrar(String texto, Long categoriaId, List<Long> talleIds,
            List<Long> colorIds) {
        List<Specification<Prenda>> filtros = new ArrayList<>();
        filtros.add(activas());
        if (texto != null && !texto.isBlank()) {
            filtros.add(PrendaSpecs.nombreContiene(texto));
        }
        if (categoriaId != null) {
            filtros.add(PrendaSpecs.deCategoria(categoriaId));
        }
        if (!vacia(talleIds) || !vacia(colorIds)) {
            filtros.add(conStockEn(talleIds, colorIds));
        }
        return Specification.allOf(filtros);
    }

    static Specification<Prenda> activas() {
        return (root, query, cb) -> cb.isTrue(root.get("activa"));
    }

    /**
     * Existe una variante de la prenda con stock, con un talle de la lista y un color de la lista (RN-5).
     * Talle y color se piden en la MISMA variante: "M negro (0)" + "L negro (2)" no cumple "M y negro"
     * (CA-8). Con un JOIN a variantes la prenda saldría repetida una vez por variante; con EXISTS sale
     * una sola vez y la paginación se sigue haciendo en la base.
     */
    static Specification<Prenda> conStockEn(List<Long> talleIds, List<Long> colorIds) {
        return (root, query, cb) -> cb.exists(varianteConStock(root, query, cb, talleIds, colorIds));
    }

    /**
     * SELECT 1 FROM variante v WHERE v.prenda = (la prenda de afuera) AND v.stock > 0
     * [AND v.talle IN (...)] [AND v.color IN (...)]. Sin listas, es "tiene alguna variante con stock".
     * También lo usa el orden (las prendas sin stock al final).
     */
    static Subquery<Integer> varianteConStock(Root<Prenda> prenda, CriteriaQuery<?> query, CriteriaBuilder cb,
            List<Long> talleIds, List<Long> colorIds) {
        Subquery<Integer> sub = query.subquery(Integer.class);
        Root<Variante> v = sub.from(Variante.class);
        List<Predicate> condiciones = new ArrayList<>();
        condiciones.add(cb.equal(v.get("prenda"), prenda));
        condiciones.add(cb.greaterThan(v.get("stock"), 0));
        if (!vacia(talleIds)) {
            condiciones.add(v.get("talle").get("id").in(talleIds));
        }
        if (!vacia(colorIds)) {
            condiciones.add(v.get("color").get("id").in(colorIds));
        }
        return sub.select(cb.literal(1)).where(condiciones.toArray(Predicate[]::new));
    }

    /**
     * El ORDER BY de la grilla: primero las que tienen stock y al final las que no (RN-3), después el
     * criterio elegido y por último el id, para que una prenda no salte de una página a otra.
     *
     * Spring Data solo sabe ordenar por campos (Sort), no por una expresión como "¿tiene stock?". Desde
     * una Specification sí se puede: se escribe el orderBy en la consulta y el Pageable va SIN Sort
     * (si tuviera, Spring lo pisaría). No agrega ninguna condición al WHERE.
     *
     * Spring Data usa la misma Specification para contar el total (SELECT count(...)). Ahí el orden
     * sobra, así que solo se agrega cuando la consulta no es la del conteo.
     */
    static Specification<Prenda> ordenar(Orden orden) {
        return (root, query, cb) -> {
            if (!esConteo(query)) {
                // CASE WHEN EXISTS (variante con stock) THEN 0 ELSE 1 END: 0 va antes que 1
                Expression<Integer> sinStock = cb.<Integer>selectCase()
                        .when(cb.exists(varianteConStock(root, query, cb, null, null)), 0)
                        .otherwise(1);
                Order criterio = switch (orden) {
                    case NUEVAS -> cb.desc(root.get("creadoEn"));
                    case PRECIO_ASC -> cb.asc(root.get("precio"));
                    case PRECIO_DESC -> cb.desc(root.get("precio"));
                };
                query.orderBy(cb.asc(sinStock), criterio, cb.desc(root.get("id")));
            }
            return cb.conjunction(); // "siempre verdadero": no filtra nada
        };
    }

    private static boolean esConteo(CriteriaQuery<?> query) {
        return query.getResultType() == Long.class || query.getResultType() == long.class;
    }

    private static boolean vacia(List<Long> lista) {
        return lista == null || lista.isEmpty();
    }
}

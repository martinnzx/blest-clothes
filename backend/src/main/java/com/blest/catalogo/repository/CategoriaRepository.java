package com.blest.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.blest.catalogo.domain.Categoria;

/**
 * Acceso a la tabla categoria.
 */
public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    /** ¿Ya hay una categoría con este nombre, sin importar mayúsculas? Para dar el mensaje de CA-2. */
    boolean existsByNombreIgnoreCase(String nombre);

    /** Lo mismo, pero sin contar a la categoría que se está renombrando ("tops" → "Tops" vale). */
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);

    /**
     * Todas las categorías con su cantidad de prendas, en una sola consulta (CA-1).
     * LEFT JOIN para que también salgan las que no tienen ninguna (con 0).
     * Es JPQL: habla de entidades (Categoria, Prenda) y no de tablas, y Hibernate la revisa al arrancar.
     * Los alias (AS id, AS nombre...) tienen que coincidir con los getters de la proyección.
     */
    @Query("""
            SELECT c.id AS id, c.nombre AS nombre, count(p) AS cantidadPrendas
            FROM Categoria c
            LEFT JOIN Prenda p ON p.categoria = c
            GROUP BY c.id, c.nombre
            ORDER BY lower(c.nombre)
            """)
    List<CategoriaConCantidad> listarConCantidadDePrendas();

    /** Cuántas prendas usan esta categoría: si es más de 0, no se puede borrar (CA-4). */
    @Query("SELECT count(p) FROM Prenda p WHERE p.categoria.id = :id")
    long contarPrendas(Long id);

    /**
     * Las categorías que tienen al menos una prenda activa, por nombre: los chips del catálogo público
     * (CA-6). Una categoría vacía no se ofrece, porque tocarla no mostraría nada.
     */
    @Query("""
            SELECT c FROM Categoria c
            WHERE EXISTS (SELECT 1 FROM Prenda p WHERE p.categoria = c AND p.activa = true)
            ORDER BY lower(c.nombre)
            """)
    List<Categoria> listarConPrendasActivas();

    /**
     * Las categorías con prendas activas, de más a menos prendas, cada una con la foto que la representa en el
     * inicio del catálogo (RN-2 y RN-3 del rediseño visual): la primera foto de su prenda activa más nueva, con
     * prioridad para las que tienen stock.
     *
     * Es SQL de Postgres (nativeQuery) por el DISTINCT ON, que en JPQL no existe: ordena las filas y se queda con
     * la PRIMERA de cada categoría. El ORDER BY de adentro decide cuál gana, y tiene que empezar por la misma
     * columna del DISTINCT ON. Postgres ordena false antes que true, por eso "tiene stock" va con DESC.
     */
    @Query(value = """
            SELECT c.id AS id, c.nombre AS nombre, elegida.clave AS clave
            FROM categoria c
            JOIN (
                SELECT categoria_id, count(*) AS cantidad
                FROM prenda
                WHERE activa
                GROUP BY categoria_id
            ) activas ON activas.categoria_id = c.id
            JOIN (
                SELECT DISTINCT ON (p.categoria_id) p.categoria_id, f.clave
                FROM prenda p
                LEFT JOIN foto_prenda f ON f.prenda_id = p.id
                WHERE p.activa
                ORDER BY p.categoria_id,
                    EXISTS (SELECT 1 FROM variante v WHERE v.prenda_id = p.id AND v.stock > 0) DESC,
                    p.creado_en DESC, p.id DESC,
                    f.orden, f.id
            ) elegida ON elegida.categoria_id = c.id
            ORDER BY activas.cantidad DESC, lower(c.nombre), c.id
            """, nativeQuery = true)
    List<CategoriaConClave> listarConFoto();

    /** La clave de la foto, o null si la prenda elegida no tiene ninguna (no debería pasar con una activa). */
    interface CategoriaConClave {
        Long getId();

        String getNombre();

        String getClave();
    }

    /**
     * Proyección: Spring Data arma un objeto con estos getters a partir de cada fila de la consulta.
     * Solo trae las columnas que se piden, no la entidad completa.
     */
    interface CategoriaConCantidad {
        Long getId();

        String getNombre();

        long getCantidadPrendas();
    }
}

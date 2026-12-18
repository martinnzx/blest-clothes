package com.blest.shared;

import java.util.List;

import org.springframework.data.domain.Page;

/**
 * Una página de resultados, tal como la recibe el frontend.
 * Se usa en lugar de devolver el Page de Spring crudo, para no atar el JSON a una clase interna
 * de Spring Data (plan 002, "Paginación").
 *
 * @param contenido      los elementos de esta página
 * @param pagina         el número de página, empezando en 0
 * @param tamanio        cuántos elementos entran por página
 * @param totalElementos cuántos hay en total (para mostrar "34 prendas")
 * @param ultima         true si no hay más páginas (para ocultar "Ver más")
 */
public record PaginaResponse<T>(List<T> contenido, int pagina, int tamanio, long totalElementos, boolean ultima) {

    public static <T> PaginaResponse<T> de(Page<T> page) {
        return new PaginaResponse<>(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.isLast());
    }
}

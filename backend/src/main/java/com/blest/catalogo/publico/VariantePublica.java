package com.blest.catalogo.publico;

/**
 * Una variante como la ve la clienta: talle, color y si hay, pero nunca cuántas unidades (RN-2).
 *
 * @param talleOrden    para mostrar los talles en su orden (S &lt; M &lt; L…)
 * @param muestra       el hex del color, para dibujar el circulito
 * @param disponible    true si tiene stock; si no, el talle y el color se muestran tachados (CA-18)
 * @param pocasUnidades true si quedan entre 1 y {@link CatalogoService#POCAS_UNIDADES} (RN-4)
 */
public record VariantePublica(
        Long talleId,
        String talle,
        int talleOrden,
        Long colorId,
        String color,
        String muestra,
        boolean disponible,
        boolean pocasUnidades) {
}

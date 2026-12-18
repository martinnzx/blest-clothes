package com.blest.catalogo.publico;

/**
 * El aviso de stock bajo de una variante (RN-4, CA-20). Es lo único que el catálogo dice del stock
 * además de "hay o no hay": con 3 unidades o más no hay aviso, y el número nunca sale (RN-2).
 */
public enum AvisoStock {

    /** Queda 1: "Última unidad". */
    ULTIMA_UNIDAD,

    /** Quedan entre 2 y {@link CatalogoService#POCAS_UNIDADES}: "Últimas unidades". */
    ULTIMAS_UNIDADES;

    /** El aviso que corresponde a ese stock, o null si no hace falta avisar (0, o más de POCAS_UNIDADES). */
    public static AvisoStock de(int stock) {
        if (stock == 1) {
            return ULTIMA_UNIDAD;
        }
        if (stock > 1 && stock <= CatalogoService.POCAS_UNIDADES) {
            return ULTIMAS_UNIDADES;
        }
        return null;
    }
}

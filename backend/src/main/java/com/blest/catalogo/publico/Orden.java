package com.blest.catalogo.publico;

import java.util.Arrays;

/**
 * Los órdenes de la grilla del catálogo (HU-003.3). En la URL se escriben en minúscula y con guion
 * (?orden=precio-asc), que es lo que se comparte por WhatsApp. Un enum en lugar del "sort" libre de
 * Spring: no hay que validar nombres de campos y siempre se agrega el desempate por id.
 */
public enum Orden {

    /** Por defecto: las más nuevas primero (CA-12). */
    NUEVAS("nuevas"),
    PRECIO_ASC("precio-asc"),
    PRECIO_DESC("precio-desc");

    private final String valor;

    Orden(String valor) {
        this.valor = valor;
    }

    public String valor() {
        return valor;
    }

    /**
     * El orden que corresponde al texto de la URL.
     *
     * @throws IllegalArgumentException si no es ninguno de los conocidos (Spring lo responde como 400)
     */
    public static Orden desde(String valor) {
        return Arrays.stream(values())
                .filter(o -> o.valor.equals(valor))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Orden desconocido: " + valor));
    }
}

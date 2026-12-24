package com.blest.catalogo.foto;

/**
 * Un solo lugar que sabe cómo se llaman los archivos de una foto y en qué URL pública se ven.
 * Cada foto tiene una clave (un UUID) y tres archivos: {@code <clave>.jpg}, {@code <clave>-med.jpg} y
 * {@code <clave>-min.jpg}.
 */
public final class FotoUrls {

    /** Lo sirve FotosWebConfig, sin login (SecurityConfig deja pasar /api/public/**). */
    public static final String RUTA_PUBLICA = "/api/public/fotos/";

    private FotoUrls() {
    }

    public static String archivoGrande(String clave) {
        return clave + ".jpg";
    }

    public static String archivoMediana(String clave) {
        return clave + "-med.jpg";
    }

    public static String archivoMiniatura(String clave) {
        return clave + "-min.jpg";
    }

    public static String urlGrande(String clave) {
        return RUTA_PUBLICA + archivoGrande(clave);
    }

    /** La del catálogo: la grilla, las categorías y las recién llegadas. */
    public static String urlMediana(String clave) {
        return RUTA_PUBLICA + archivoMediana(clave);
    }

    public static String urlMiniatura(String clave) {
        return RUTA_PUBLICA + archivoMiniatura(clave);
    }
}

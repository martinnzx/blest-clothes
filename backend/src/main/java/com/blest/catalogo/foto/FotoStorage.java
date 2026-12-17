package com.blest.catalogo.foto;

/**
 * Dónde viven los archivos de las fotos. Es una interfaz para poder cambiar el disco local
 * (FotoStorageLocal) por un proveedor en la nube en el deploy (Fase 6) sin tocar el resto.
 */
public interface FotoStorage {

    /** Guarda el archivo con ese nombre. Si ya existía, lo reemplaza. */
    void guardar(String nombre, byte[] contenido);

    /** Borra el archivo. Si no existe, no hace nada: borrar dos veces no es un error. */
    void borrar(String nombre);
}

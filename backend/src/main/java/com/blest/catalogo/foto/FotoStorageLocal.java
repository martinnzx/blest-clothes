package com.blest.catalogo.foto;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Guarda las fotos como archivos en una carpeta del disco (blest.fotos.carpeta).
 * Los nombres los arma FotoService con un UUID, así que nunca chocan ni dicen nada de la prenda.
 */
@Component
public class FotoStorageLocal implements FotoStorage {

    private static final Logger log = LoggerFactory.getLogger(FotoStorageLocal.class);

    /**
     * Solo letras, números, guiones y puntos, y sin "..": así un nombre no puede salir de la carpeta
     * (por ejemplo "../../application.yml"). Es una segunda defensa: los nombres los arma el backend.
     */
    private static final Pattern NOMBRE_VALIDO = Pattern.compile("^(?!.*\\.\\.)[A-Za-z0-9._-]+$");

    private final Path carpeta;

    public FotoStorageLocal(FotosProperties properties) {
        this.carpeta = properties.carpeta().toAbsolutePath().normalize();
        try {
            Files.createDirectories(carpeta); // la primera vez no existe
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo crear la carpeta de fotos " + carpeta, e);
        }
    }

    @Override
    public void guardar(String nombre, byte[] contenido) {
        try {
            Files.write(ruta(nombre), contenido);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo guardar la foto " + nombre, e);
        }
    }

    /**
     * Si falla, solo lo deja en el log: se llama después de que la base ya cambió, y como mucho queda
     * un archivo huérfano en el disco. Eso es mejor que devolver un error por algo que ya se guardó.
     */
    @Override
    public void borrar(String nombre) {
        try {
            Files.deleteIfExists(ruta(nombre));
        } catch (IOException e) {
            log.warn("No se pudo borrar la foto {}: {}", nombre, e.getMessage());
        }
    }

    private Path ruta(String nombre) {
        if (!NOMBRE_VALIDO.matcher(nombre).matches()) {
            throw new IllegalArgumentException("Nombre de foto inválido: " + nombre);
        }
        return carpeta.resolve(nombre);
    }
}

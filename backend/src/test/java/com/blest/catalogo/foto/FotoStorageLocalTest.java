package com.blest.catalogo.foto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** Guarda y borra fotos en una carpeta temporal que JUnit crea y limpia solo (@TempDir). */
class FotoStorageLocalTest {

    @TempDir
    private Path temporal;

    private Path carpeta;
    private FotoStorageLocal storage;

    @BeforeEach
    void setUp() {
        carpeta = temporal.resolve("fotos"); // todavía no existe: el storage la crea
        storage = new FotoStorageLocal(new FotosProperties(carpeta));
    }

    @Test
    void creaLaCarpetaSiNoExiste() {
        assertThat(carpeta).isDirectory();
    }

    @Test
    void guardaElArchivoConEseNombre() throws Exception {
        storage.guardar("abc-123.jpg", new byte[] { 1, 2, 3 });

        assertThat(Files.readAllBytes(carpeta.resolve("abc-123.jpg"))).containsExactly(1, 2, 3);
    }

    @Test
    void borraElArchivo() {
        storage.guardar("abc-123.jpg", new byte[] { 1 });

        storage.borrar("abc-123.jpg");

        assertThat(carpeta.resolve("abc-123.jpg")).doesNotExist();
    }

    @Test
    void borrarUnArchivoQueNoExisteNoEsUnError() {
        assertThatCode(() -> storage.borrar("no-existe.jpg")).doesNotThrowAnyException();
    }

    @Test
    void noAceptaNombresQueSalganDeLaCarpeta() {
        assertThatThrownBy(() -> storage.guardar("../afuera.jpg", new byte[] { 1 }))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.guardar("sub/carpeta.jpg", new byte[] { 1 }))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(temporal.resolve("afuera.jpg")).doesNotExist();
    }
}

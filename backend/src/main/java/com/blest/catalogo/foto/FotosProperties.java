package com.blest.catalogo.foto;

import java.nio.file.Path;

import jakarta.validation.constraints.NotNull;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Configuración de las fotos, leída de {@code blest.fotos.*}.
 *
 * @param carpeta dónde se guardan los archivos. En dev, ./data/fotos (en .gitignore); en los tests,
 *                una carpeta temporal; en producción llega por la variable FOTOS_CARPETA.
 */
@Validated
@ConfigurationProperties("blest.fotos")
public record FotosProperties(@NotNull Path carpeta) {
}

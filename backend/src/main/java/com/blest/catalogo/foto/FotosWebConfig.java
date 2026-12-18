package com.blest.catalogo.foto;

import java.time.Duration;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Sirve los archivos de las fotos en /api/public/fotos/** directo desde la carpeta, sin pasar por un
 * controller (CA-22). Es público: las clientas ven las fotos en el catálogo sin login.
 *
 * Cache de 1 año e "immutable": el nombre de cada archivo es un UUID que nunca se reutiliza, así que su
 * contenido no cambia jamás. El navegador (y más adelante un CDN) la guarda y no la vuelve a pedir.
 */
@Configuration
public class FotosWebConfig implements WebMvcConfigurer {

    private final FotosProperties properties;

    public FotosWebConfig(FotosProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String carpeta = properties.carpeta().toAbsolutePath().normalize().toUri().toString();
        if (!carpeta.endsWith("/")) {
            carpeta += "/"; // sin la barra final, Spring la toma como un archivo y no encuentra nada
        }
        registry.addResourceHandler(FotoUrls.RUTA_PUBLICA + "**")
                .addResourceLocations(carpeta)
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }
}

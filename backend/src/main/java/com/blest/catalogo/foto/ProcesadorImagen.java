package com.blest.catalogo.foto;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import org.springframework.stereotype.Component;

import com.blest.shared.DatosInvalidosException;

/**
 * Convierte la foto que sube la dueña en las tres versiones que se guardan (CA-22 de la 002), en JPEG comprimido:
 * una grande de hasta 1600 px, para la pantalla de la prenda; una mediana de hasta 800, para el catálogo (CA-5 del
 * rediseño visual); y una miniatura de hasta 400, para el panel.
 *
 * El backend no confía en lo que llega (CA-18): no mira la extensión ni el Content-Type, que los puede
 * poner cualquiera, sino los bytes del archivo. Solo usa la librería que trae Java (ImageIO).
 */
@Component
public class ProcesadorImagen {

    static final int LADO_GRANDE = 1600;
    static final int LADO_MEDIANA = 800;
    static final int LADO_MINIATURA = 400;
    static final float CALIDAD_JPEG = 0.8f;

    /**
     * Más píxeles que esto se rechaza antes de decodificar: una "bomba" de pocos KB puede decir que mide
     * 50.000 × 50.000 y pedir 10 GB de memoria al abrirla. 250 MP cubre cualquier celular actual.
     */
    static final long MAX_PIXELES = 250_000_000L;

    static final String NO_ES_IMAGEN = "El archivo no es una imagen JPEG o PNG.";
    static final String DEMASIADO_GRANDE = "La imagen tiene demasiados píxeles. Probá con una foto más chica.";

    private static final Set<String> FORMATOS_ACEPTADOS = Set.of("jpeg", "png");

    /** Las tres versiones listas para guardar. */
    public record ImagenProcesada(byte[] grande, byte[] mediana, byte[] miniatura) {
    }

    public ImagenProcesada procesar(byte[] original) {
        BufferedImage imagen = leer(original);
        return new ImagenProcesada(
                aJpeg(achicar(imagen, LADO_GRANDE)),
                aJpeg(achicar(imagen, LADO_MEDIANA)),
                aJpeg(achicar(imagen, LADO_MINIATURA)));
    }

    /**
     * Lee la imagen en 3 pasos: (1) reconoce el formato por los bytes, (2) mira las medidas en el
     * encabezado SIN decodificar, y (3) recién entonces la decodifica. Si es mucho más grande de lo
     * necesario, la decodifica salteando píxeles (subsampling), que usa mucha menos memoria.
     */
    private BufferedImage leer(byte[] original) {
        try (ImageInputStream entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
            if (entrada == null) {
                throw new DatosInvalidosException(NO_ES_IMAGEN);
            }
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(entrada); // reconoce el formato por los bytes
            if (!lectores.hasNext()) {
                throw new DatosInvalidosException(NO_ES_IMAGEN);
            }
            ImageReader lector = lectores.next();
            try {
                if (!FORMATOS_ACEPTADOS.contains(lector.getFormatName().toLowerCase(Locale.ROOT))) {
                    throw new DatosInvalidosException(NO_ES_IMAGEN);
                }
                lector.setInput(entrada, true, true);

                int ancho = lector.getWidth(0); // solo lee el encabezado
                int alto = lector.getHeight(0);
                if ((long) ancho * alto > MAX_PIXELES) {
                    throw new DatosInvalidosException(DEMASIADO_GRANDE);
                }

                // Ej.: una foto de 8000 px se decodifica a 4000 px (1 de cada 2), y de ahí se achica a 1600
                int salto = Math.max(1, Math.max(ancho, alto) / (LADO_GRANDE * 2));
                ImageReadParam parametros = lector.getDefaultReadParam();
                parametros.setSourceSubsampling(salto, salto, 0, 0);
                return lector.read(0, parametros);
            } finally {
                lector.dispose();
            }
        } catch (DatosInvalidosException e) {
            throw e; // ya tiene su mensaje
        } catch (IOException | RuntimeException e) {
            // Archivo cortado, corrupto o con una variante de JPEG que Java no lee (ej. CMYK)
            throw new DatosInvalidosException(NO_ES_IMAGEN);
        }
    }

    /**
     * Achica la imagen para que su lado más largo mida como mucho maxLado, sin agrandarla nunca.
     * Siempre devuelve una imagen RGB con fondo blanco: JPEG no tiene transparencia, así que un PNG
     * transparente queda sobre blanco en vez de sobre negro.
     * Si hay que achicar mucho, lo hace a la mitad varias veces: de un solo salto se ve "pixelado".
     */
    static BufferedImage achicar(BufferedImage imagen, int maxLado) {
        int ladoMayor = Math.max(imagen.getWidth(), imagen.getHeight());
        double escala = Math.min(1.0, (double) maxLado / ladoMayor);
        int anchoFinal = Math.max(1, (int) Math.round(imagen.getWidth() * escala));
        int altoFinal = Math.max(1, (int) Math.round(imagen.getHeight() * escala));

        BufferedImage actual = imagen;
        int ancho = imagen.getWidth();
        int alto = imagen.getHeight();
        do {
            ancho = Math.max(anchoFinal, ancho / 2);
            alto = Math.max(altoFinal, alto / 2);
            actual = dibujar(actual, ancho, alto);
        } while (ancho > anchoFinal || alto > altoFinal);
        return actual;
    }

    private static BufferedImage dibujar(BufferedImage origen, int ancho, int alto) {
        BufferedImage destino = new BufferedImage(ancho, alto, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = destino.createGraphics();
        try {
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, ancho, alto);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(origen, 0, 0, ancho, alto, null);
        } finally {
            g.dispose();
        }
        return destino;
    }

    /** Escribe la imagen como JPEG con calidad 0,8: casi igual a la vista y mucho más liviana. */
    private static byte[] aJpeg(BufferedImage imagen) {
        ImageWriter escritor = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ImageOutputStream salida = ImageIO.createImageOutputStream(bytes)) {
            escritor.setOutput(salida);
            ImageWriteParam parametros = escritor.getDefaultWriteParam();
            parametros.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            parametros.setCompressionQuality(CALIDAD_JPEG);
            escritor.write(null, new IIOImage(imagen, null, null), parametros);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo escribir el JPEG", e);
        } finally {
            escritor.dispose();
        }
        return bytes.toByteArray();
    }
}

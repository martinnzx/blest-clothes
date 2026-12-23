package com.blest.catalogo.foto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.zip.CRC32;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.junit.jupiter.api.Test;

import com.blest.catalogo.foto.ProcesadorImagen.ImagenProcesada;
import com.blest.shared.DatosInvalidosException;

/**
 * El procesador con imágenes armadas en memoria: un JPEG y un PNG válidos, un archivo que no es una
 * imagen, un formato no aceptado y una imagen "gigante" que se rechaza sin decodificarla.
 */
class ProcesadorImagenTest {

    private final ProcesadorImagen procesador = new ProcesadorImagen();

    /** Una imagen de ese tamaño en ese formato, con un rectángulo de color para que no sea lisa. */
    static byte[] imagen(int ancho, int alto, String formato, int tipo) throws Exception {
        BufferedImage imagen = new BufferedImage(ancho, alto, tipo);
        Graphics2D g = imagen.createGraphics();
        g.setColor(Color.PINK);
        g.fillRect(ancho / 4, alto / 4, ancho / 2, alto / 2);
        g.dispose();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagen, formato, bytes);
        return bytes.toByteArray();
    }

    /** Lee el formato y las medidas de lo que devolvió el procesador. */
    private static String describir(byte[] bytes) throws Exception {
        try (ImageInputStream entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            ImageReader lector = ImageIO.getImageReaders(entrada).next();
            lector.setInput(entrada);
            return lector.getFormatName().toLowerCase() + " " + lector.getWidth(0) + "x" + lector.getHeight(0);
        }
    }

    @Test
    void unJpegGrandeSaleAchicadoEnLasDosMedidas() throws Exception {
        byte[] foto = imagen(3000, 2000, "jpg", BufferedImage.TYPE_INT_RGB);

        ImagenProcesada resultado = procesador.procesar(foto);

        assertThat(describir(resultado.grande())).isEqualTo("jpeg 1600x1067");   // mantiene la proporción
        assertThat(describir(resultado.mediana())).isEqualTo("jpeg 800x533");
        assertThat(describir(resultado.miniatura())).isEqualTo("jpeg 400x267");
        assertThat(resultado.grande().length).isLessThan(foto.length);
    }

    @Test
    void unaFotoVerticalSeAchicaPorSuLadoMasLargo() throws Exception {
        ImagenProcesada resultado = procesador.procesar(imagen(1200, 4000, "jpg", BufferedImage.TYPE_INT_RGB));

        assertThat(describir(resultado.grande())).isEqualTo("jpeg 480x1600");
        assertThat(describir(resultado.mediana())).isEqualTo("jpeg 240x800");
        assertThat(describir(resultado.miniatura())).isEqualTo("jpeg 120x400");
    }

    @Test
    void unPngChicoConTransparenciaSaleEnJpegSinAgrandarse() throws Exception {
        ImagenProcesada resultado = procesador.procesar(imagen(500, 300, "png", BufferedImage.TYPE_INT_ARGB));

        assertThat(describir(resultado.grande())).isEqualTo("jpeg 500x300"); // no se agranda
        assertThat(describir(resultado.mediana())).isEqualTo("jpeg 500x300"); // no se agranda
        assertThat(describir(resultado.miniatura())).isEqualTo("jpeg 400x240");
    }

    @Test
    void lasPartesTransparentesQuedanBlancas() throws Exception {
        ImagenProcesada resultado = procesador.procesar(imagen(500, 300, "png", BufferedImage.TYPE_INT_ARGB));

        BufferedImage grande = ImageIO.read(new ByteArrayInputStream(resultado.grande()));
        Color esquina = new Color(grande.getRGB(0, 0)); // fuera del rectángulo: era transparente
        assertThat(esquina.getRed()).isGreaterThan(245);
        assertThat(esquina.getGreen()).isGreaterThan(245);
        assertThat(esquina.getBlue()).isGreaterThan(245);
    }

    @Test
    void unArchivoQueNoEsUnaImagenSeRechaza() {
        byte[] texto = "esto no es una foto, aunque se llame foto.jpg".getBytes(StandardCharsets.UTF_8);

        assertThatThrownBy(() -> procesador.procesar(texto))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage("El archivo no es una imagen JPEG o PNG.");
    }

    @Test
    void unaImagenDeOtroFormatoSeRechaza() throws Exception {
        byte[] gif = imagen(100, 100, "gif", BufferedImage.TYPE_INT_RGB);

        assertThatThrownBy(() -> procesador.procesar(gif))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage("El archivo no es una imagen JPEG o PNG.");
    }

    @Test
    void unJpegCortadoSeRechaza() throws Exception {
        byte[] foto = imagen(800, 600, "jpg", BufferedImage.TYPE_INT_RGB);
        byte[] cortado = Arrays.copyOf(foto, 100);

        assertThatThrownBy(() -> procesador.procesar(cortado)).isInstanceOf(DatosInvalidosException.class);
    }

    @Test
    void unaImagenGiganteSeRechazaSinDecodificarla() {
        // Un PNG de pocos bytes que DICE medir 20.000 × 20.000 (400 MP): una "bomba" de memoria.
        // Si el procesador intentara decodificarlo, fallaría por falta de memoria o datos, no con este mensaje.
        byte[] bomba = pngQueDiceMedir(20_000, 20_000);

        assertThatThrownBy(() -> procesador.procesar(bomba))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage("La imagen tiene demasiados píxeles. Probá con una foto más chica.");
    }

    /** Solo la firma de PNG y el encabezado IHDR (con su CRC), sin los datos de la imagen. */
    private static byte[] pngQueDiceMedir(int ancho, int alto) {
        ByteBuffer ihdr = ByteBuffer.allocate(17);
        ihdr.put("IHDR".getBytes(StandardCharsets.US_ASCII));
        ihdr.putInt(ancho).putInt(alto);
        ihdr.put((byte) 8).put((byte) 2).put((byte) 0).put((byte) 0).put((byte) 0); // 8 bits, RGB
        CRC32 crc = new CRC32();
        crc.update(ihdr.array());

        ByteBuffer png = ByteBuffer.allocate(8 + 4 + 17 + 4);
        png.put(new byte[] { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n' });
        png.putInt(13).put(ihdr.array()).putInt((int) crc.getValue());
        return png.array();
    }
}

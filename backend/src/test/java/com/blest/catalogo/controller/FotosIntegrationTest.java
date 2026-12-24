package com.blest.catalogo.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.blest.TestcontainersConfiguration;
import com.blest.catalogo.foto.FotosProperties;

/**
 * Las fotos de punta a punta: multipart real, Postgres real y archivos de verdad en la carpeta
 * temporal de los tests (CA-17 a CA-22 y CA-25).
 *
 * Este test NO es @Transactional, a diferencia de los otros: los archivos se borran DESPUÉS del commit,
 * y con un rollback al final del test ese momento nunca llegaría. Por eso cada test borra a mano su
 * prenda en @AfterEach (las variantes y las fotos se van con ella, por el ON DELETE CASCADE).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class FotosIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private FotosProperties fotosProperties;

    private Long prendaId;
    private String url;

    @BeforeEach
    void crearPrenda() {
        prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top con fotos', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
        url = "/api/admin/prendas/" + prendaId + "/fotos";
    }

    @AfterEach
    void borrarPrenda() {
        jdbc.update("DELETE FROM prenda WHERE id = ?", prendaId);
    }

    /** Un JPEG de verdad, de 2000 × 1500, como el que mandaría el celular. */
    private static MockMultipartFile jpeg() throws Exception {
        BufferedImage imagen = new BufferedImage(2000, 1500, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = imagen.createGraphics();
        g.setColor(Color.PINK);
        g.fillRect(500, 400, 1000, 700);
        g.dispose();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagen, "jpg", bytes);
        return new MockMultipartFile("archivo", "foto.jpg", "image/jpeg", bytes.toByteArray());
    }

    private ResultActions subir(MockMultipartFile archivo) throws Exception {
        return mockMvc.perform(multipart(url).file(archivo).with(jwt()));
    }

    /** Sube un JPEG y devuelve la URL de la versión grande. */
    private String subirJpeg() throws Exception {
        String json = subir(jpeg()).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.replaceAll("^.*\"url\":\"([^\"]+)\".*$", "$1");
    }

    /** El archivo en el disco que corresponde a una URL pública. */
    private Path archivo(String urlPublica) {
        return fotosProperties.carpeta().resolve(urlPublica.substring(urlPublica.lastIndexOf('/') + 1));
    }

    private Long insertarFoto(String clave, int orden) {
        return jdbc.queryForObject("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, ?, ?) RETURNING id",
                Long.class, prendaId, clave, orden);
    }

    // ---- Subir ----

    @Test
    void subeUnaFotoYGuardaLasDosVersiones() throws Exception { // CA-17, CA-22
        subir(jpeg())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.orden").value(1))
                .andExpect(jsonPath("$.url").value(matchesPattern("/api/public/fotos/[0-9a-f-]{36}\\.jpg")))
                .andExpect(jsonPath("$.urlMiniatura").value(endsWith("-min.jpg")));

        String clave = jdbc.queryForObject("SELECT clave FROM foto_prenda WHERE prenda_id = ?", String.class, prendaId);
        assertThat(fotosProperties.carpeta().resolve(clave + ".jpg")).exists();
        assertThat(fotosProperties.carpeta().resolve(clave + "-med.jpg")).exists();
        assertThat(fotosProperties.carpeta().resolve(clave + "-min.jpg")).exists();
    }


    @Test
    void laFotoSeVePorSuUrlPublicaSinLoginYConCacheLargo() throws Exception { // CA-22
        String urlGrande = subirJpeg();

        mockMvc.perform(get(urlGrande)) // sin jwt()
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("Cache-Control", containsString("max-age=31536000")))
                .andExpect(header().string("Cache-Control", containsString("immutable")));
    }

    @Test
    void unArchivoQueNoEsUnaImagenSeRechazaYNoSeGuardaNada() throws Exception { // CA-18
        long archivosAntes;
        try (var lista = Files.list(fotosProperties.carpeta())) {
            archivosAntes = lista.count();
        }
        MockMultipartFile falso = new MockMultipartFile("archivo", "foto.jpg", "image/jpeg",
                "no soy una foto".getBytes(StandardCharsets.UTF_8));

        subir(falso)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El archivo no es una imagen JPEG o PNG."));

        assertThat(
                jdbc.queryForObject("SELECT count(*) FROM foto_prenda WHERE prenda_id = ?", Integer.class, prendaId))
                .isZero();
        try (var lista = Files.list(fotosProperties.carpeta())) {
            assertThat(lista.count()).isEqualTo(archivosAntes);
        }
    }

    @Test
    void sinElArchivoDa400() throws Exception {
        mockMvc.perform(multipart(url).with(jwt()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void conOchoFotosNoDejaSubirOtra() throws Exception { // CA-19
        for (int i = 1; i <= 8; i++) {
            insertarFoto("foto-" + prendaId + "-" + i, i);
        }

        subir(jpeg())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("La prenda ya tiene 8 fotos, el máximo. Borrá una para agregar otra."));
    }

    // ---- Reordenar ----

    @Test
    void reordenaYLaPrimeraPasaASerLaPortada() throws Exception { // CA-20
        Long a = insertarFoto("a-" + prendaId, 1);
        Long b = insertarFoto("b-" + prendaId, 2);
        Long c = insertarFoto("c-" + prendaId, 3);

        mockMvc.perform(put(url + "/orden").with(jwt()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\": [" + c + ", " + a + ", " + b + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(c))
                .andExpect(jsonPath("$[0].orden").value(1));

        mockMvc.perform(get("/api/admin/prendas/" + prendaId).with(jwt())) // quedó guardado
                .andExpect(jsonPath("$.fotos[0].id").value(c))
                .andExpect(jsonPath("$.fotos[1].id").value(a))
                .andExpect(jsonPath("$.fotos[2].id").value(b));
    }

    // ---- Borrar ----

    @Test
    void borraLaFotoYSusArchivos() throws Exception { // CA-21
        String urlGrande = subirJpeg();
        Long fotoId = jdbc.queryForObject("SELECT id FROM foto_prenda WHERE prenda_id = ?", Long.class, prendaId);
        assertThat(archivo(urlGrande)).exists();

        mockMvc.perform(delete(url + "/" + fotoId).with(jwt()))
                .andExpect(status().isNoContent());

        assertThat(archivo(urlGrande)).doesNotExist();
        assertThat(archivo(urlGrande.replace(".jpg", "-med.jpg"))).doesNotExist();
        assertThat(archivo(urlGrande.replace(".jpg", "-min.jpg"))).doesNotExist();
        mockMvc.perform(get(urlGrande)).andExpect(status().isNotFound());
    }

    @Test
    void noSePuedeBorrarLaUltimaFotoDeUnaPrendaActiva() throws Exception { // CA-25
        Long fotoId = insertarFoto("unica-" + prendaId, 1);
        jdbc.update("UPDATE prenda SET activa = true WHERE id = ?", prendaId);

        mockMvc.perform(delete(url + "/" + fotoId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Es la última foto de una prenda activa. Desactivá la prenda primero."));
    }
}

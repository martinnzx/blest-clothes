package com.blest.catalogo.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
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
 * Activar, desactivar y borrar una prenda de punta a punta (CA-23 a CA-27).
 * Igual que FotosIntegrationTest, NO es @Transactional: el borrado de los archivos pasa después del
 * commit. Cada test borra su prenda al final (si el test no la borró ya).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ActivarYBorrarIntegrationTest {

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
                VALUES ('Top a activar', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
        url = "/api/admin/prendas/" + prendaId;
    }

    @AfterEach
    void borrarPrenda() {
        jdbc.update("DELETE FROM prenda WHERE id = ?", prendaId);
    }

    private ResultActions activa(boolean activa) throws Exception {
        return mockMvc.perform(put(url + "/activa").with(jwt()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"activa\": " + activa + "}"));
    }

    private void agregarVariante() {
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = 'S'), (SELECT id FROM color WHERE nombre = 'Negro'), 3)
                """, prendaId);
    }

    /** Sube un JPEG chico por la API (así hay archivos de verdad) y devuelve su clave. */
    private String subirFoto() throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(300, 200, BufferedImage.TYPE_INT_RGB), "jpg", bytes);
        mockMvc.perform(multipart(url + "/fotos")
                        .file(new MockMultipartFile("archivo", "foto.jpg", "image/jpeg", bytes.toByteArray()))
                        .with(jwt()))
                .andExpect(status().isCreated());
        return jdbc.queryForObject("SELECT clave FROM foto_prenda WHERE prenda_id = ? ORDER BY id DESC LIMIT 1",
                String.class, prendaId);
    }

    // ---- Activar y desactivar ----

    @Test
    void sinFotosNiVariantesNoSeActivaYDiceLoQueFalta() throws Exception { // CA-24
        activa(true)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Para activarla le falta al menos 1 foto y al menos 1 variante."));
    }

    @Test
    void conFotoYVarianteSeActivaYSeDesactivaSinPerderNada() throws Exception { // CA-23, CA-26
        agregarVariante();
        subirFoto();

        activa(true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activa").value(true));

        activa(false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activa").value(false))
                .andExpect(jsonPath("$.variantes.length()").value(1))
                .andExpect(jsonPath("$.fotos.length()").value(1));
    }

    @Test
    void sinElCampoActivaDa400() throws Exception {
        mockMvc.perform(put(url + "/activa").with(jwt()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.activa").value("Falta indicar si la prenda queda activa o no"));
    }

    // ---- Borrar (CA-27) ----

    @Test
    void unaPrendaActivaNoSeBorra() throws Exception {
        jdbc.update("UPDATE prenda SET activa = true WHERE id = ?", prendaId);

        mockMvc.perform(delete(url).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Desactivala antes de borrarla"));
    }

    @Test
    void unaPrendaInactivaSeBorraConSusVariantesFotosYArchivos() throws Exception {
        agregarVariante();
        String clave = subirFoto();
        Path grande = fotosProperties.carpeta().resolve(clave + ".jpg");
        Path mediana = fotosProperties.carpeta().resolve(clave + "-med.jpg");
        Path miniatura = fotosProperties.carpeta().resolve(clave + "-min.jpg");
        assertThat(grande).exists();

        mockMvc.perform(delete(url).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(url).with(jwt())).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM variante WHERE prenda_id = ?", Integer.class, prendaId))
                .isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM foto_prenda WHERE prenda_id = ?", Integer.class, prendaId))
                .isZero();
        assertThat(grande).doesNotExist();
        assertThat(mediana).doesNotExist();
        assertThat(miniatura).doesNotExist();
    }

    @Test
    void borrarUnaPrendaQueNoExisteDa404() throws Exception {
        mockMvc.perform(delete("/api/admin/prendas/999999").with(jwt()))
                .andExpect(status().isNotFound());
    }
}

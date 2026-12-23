package com.blest.catalogo.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;

/**
 * El catálogo público de punta a punta, contra Postgres real y **sin token** (feature 003).
 * Las prendas se insertan con SQL, como en ListadoPrendasIntegrationTest.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CatalogoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private Long prenda(String nombre, boolean activa) {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, descripcion, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, 'De algodón', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), ?, now(), now())
                RETURNING id
                """, Long.class, nombre, activa);
    }

    private void variante(Long prendaId, String talle, String color, int stock) {
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = ?), (SELECT id FROM color WHERE nombre = ?), ?)
                """, prendaId, talle, color, stock);
    }

    private void foto(Long prendaId, String clave, int orden) {
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, ?, ?)", prendaId, clave, orden);
    }

    @Test
    void elDetalleDeUnaPrendaActivaSeVeSinToken() throws Exception { // CA-14, CA-17 a CA-20
        Long top = prenda("Top morley", true);
        variante(top, "M", "Negro", 5);
        variante(top, "S", "Negro", 0);
        variante(top, "S", "Blanco", 2);
        foto(top, "top-espalda", 2);
        foto(top, "top-frente", 1);

        mockMvc.perform(get("/api/public/prendas/" + top))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Top morley"))
                .andExpect(jsonPath("$.descripcion").value("De algodón"))
                .andExpect(jsonPath("$.categoria").value("Tops"))
                .andExpect(jsonPath("$.categoriaId").value(jdbc.queryForObject(
                        "SELECT id FROM categoria WHERE nombre = 'Tops'", Integer.class)))
                .andExpect(jsonPath("$.precio").value(18000))
                .andExpect(jsonPath("$.sinStock").value(false))
                .andExpect(jsonPath("$.fotos[*].urlMiniatura").value(contains(
                        "/api/public/fotos/top-frente-min.jpg", "/api/public/fotos/top-espalda-min.jpg")))
                .andExpect(jsonPath("$.variantes[*].talle").value(contains("S", "S", "M")))
                .andExpect(jsonPath("$.variantes[*].color").value(contains("Blanco", "Negro", "Negro")))
                .andExpect(jsonPath("$.variantes[0].muestra").isNotEmpty())
                .andExpect(jsonPath("$.variantes[*].disponible").value(contains(true, false, true)))
                .andExpect(jsonPath("$.variantes[0].aviso").value("ULTIMAS_UNIDADES")) // S blanco: 2
                .andExpect(jsonPath("$.variantes[1].aviso").value(nullValue()))       // S negro: 0
                .andExpect(jsonPath("$.variantes[2].aviso").value(nullValue()));      // M negro: 5
    }

    @Test
    void elJsonNuncaTraeElNumeroDeStockNiDatosInternos() throws Exception { // RN-2
        Long top = prenda("Top morley", true);
        variante(top, "M", "Negro", 7);
        foto(top, "top-frente", 1);

        String json = mockMvc.perform(get("/api/public/prendas/" + top))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        // "sinStock" sí puede estar: lo que no puede aparecer es la clave "stock" (ni con otro nombre,
        // como "stockTotal" del admin) ni los datos internos de la prenda
        assertThat(json).doesNotContain("\"stock\"", "stockTotal", "\"activa\"", "creadoEn", "actualizadoEn");
    }

    @Test
    void unaPrendaSinStockSeVeIgualPeroMarcada() throws Exception { // CA-21
        Long top = prenda("Top morley", true);
        variante(top, "M", "Negro", 0);
        foto(top, "top-frente", 1);

        mockMvc.perform(get("/api/public/prendas/" + top))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sinStock").value(true))
                .andExpect(jsonPath("$.variantes[0].disponible").value(false));
    }

    @Test
    void unaPrendaInactivaOInexistenteDa404() throws Exception { // CA-25, RN-1
        Long inactiva = prenda("Jean mom", false);
        variante(inactiva, "M", "Negro", 3);

        mockMvc.perform(get("/api/public/prendas/" + inactiva))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Esta prenda ya no está disponible"));
        mockMvc.perform(get("/api/public/prendas/999999"))
                .andExpect(status().isNotFound());
    }
}

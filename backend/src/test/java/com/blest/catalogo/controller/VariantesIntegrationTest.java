package com.blest.catalogo.controller;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;

/**
 * Las variantes de una prenda de punta a punta, contra Postgres real (CA-12 a CA-16 y CA-25).
 * Ver CategoriaControllerIntegrationTest por qué se usan jwt() y @Transactional.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class VariantesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    private Long prendaId;
    private String url;

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, String json) throws Exception {
        return mockMvc.perform(pedido.with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private Long idDe(String tabla, String nombre) {
        return jdbc.queryForObject("SELECT id FROM " + tabla + " WHERE nombre = ?", Long.class, nombre);
    }

    private String variante(String talle, String color, String stock) {
        return """
                {"talleId": %d, "colorId": %d, "stock": %s}
                """.formatted(idDe("talle", talle), idDe("color", color), stock);
    }

    /** Agrega una variante por la API y devuelve su id. */
    private Long agregar(String talle, String color, String stock) throws Exception {
        String json = enviar(post(url), variante(talle, color, stock))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.valueOf(json.replaceAll("^\\{\"id\":(\\d+),.*$", "$1"));
    }

    @BeforeEach
    void crearPrenda() {
        prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'),
                        '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                RETURNING id
                """, Long.class);
        url = "/api/admin/prendas/" + prendaId + "/variantes";
    }

    @Test
    void agregaUnaVarianteYApareceEnLaPrenda() throws Exception { // CA-12
        enviar(post(url), variante("S", "Negro", "3"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.talle.nombre").value("S"))
                .andExpect(jsonPath("$.color.nombre").value("Negro"))
                .andExpect(jsonPath("$.color.hex").value("#000000"))
                .andExpect(jsonPath("$.stock").value(3));

        mockMvc.perform(get("/api/admin/prendas/" + prendaId).with(jwt()))
                .andExpect(jsonPath("$.variantes.length()").value(1))
                .andExpect(jsonPath("$.actualizadoEn").value(org.hamcrest.Matchers.not("2026-01-01T00:00:00Z")));
    }

    @Test
    void unaCombinacionRepetidaDa409() throws Exception { // CA-13
        agregar("S", "Negro", "3");

        enviar(post(url), variante("S", "Negro", "1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Esa combinación de talle y color ya existe"));
    }

    @Test
    void unStockNegativoOConDecimalesDa400() throws Exception { // CA-14, RN-1
        enviar(post(url), variante("S", "Negro", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.stock").value("El stock no puede ser negativo"));
        enviar(post(url), variante("S", "Negro", "2.5"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.stock").value("El stock tiene que ser un número entero"));
    }

    @Test
    void cambiaElStock() throws Exception { // CA-14
        Long varianteId = agregar("M", "Blanco", "5");

        enviar(put(url + "/" + varianteId), """
                {"stock": 0, "stockAnterior": 5}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(0));
    }

    @Test
    void siElStockYaCambioNoLoPisa() throws Exception { // una venta entró con la pantalla de la prenda abierta
        Long varianteId = agregar("M", "Blanco", "5");
        jdbc.update("UPDATE variante SET stock = 3 WHERE id = ?", varianteId);
        entityManager.clear(); // el test comparte la transacción: sin esto, JPA seguiría viendo el 5

        enviar(put(url + "/" + varianteId), """
                {"stock": 10, "stockAnterior": 5}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("ahora es 3")));
    }

    @Test
    void sinElStockAnteriorDa400() throws Exception {
        Long varianteId = agregar("M", "Blanco", "5");

        enviar(put(url + "/" + varianteId), """
                {"stock": 10}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.stockAnterior").exists());
    }

    @Test
    void unaVarianteDeOtraPrendaDa404() throws Exception {
        Long varianteId = agregar("M", "Blanco", "5");
        Long otraPrenda = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Otra', 1000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);

        enviar(put("/api/admin/prendas/" + otraPrenda + "/variantes/" + varianteId), """
                {"stock": 1, "stockAnterior": 5}
                """)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe la variante"));
    }

    @Test
    void quitaUnaVariante() throws Exception { // CA-16
        Long varianteId = agregar("S", "Negro", "3");

        mockMvc.perform(delete(url + "/" + varianteId).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/prendas/" + prendaId).with(jwt()))
                .andExpect(jsonPath("$.variantes").isEmpty());
    }

    @Test
    void noSePuedeQuitarLaUltimaVarianteDeUnaPrendaActiva() throws Exception { // CA-25
        // Se activa ANTES de agregar: todo el test es una sola transacción, y si Hibernate ya cargó
        // la prenda, no ve un UPDATE hecho por SQL por fuera de él.
        jdbc.update("UPDATE prenda SET activa = true WHERE id = ?", prendaId);
        Long varianteId = agregar("S", "Negro", "3");

        mockMvc.perform(delete(url + "/" + varianteId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Es la última variante de una prenda activa. Desactivá la prenda primero."));
    }

    @Test
    void agregarAUnaPrendaQueNoExisteDa404() throws Exception {
        enviar(post("/api/admin/prendas/999999/variantes"), variante("S", "Negro", "1"))
                .andExpect(status().isNotFound());
    }
}

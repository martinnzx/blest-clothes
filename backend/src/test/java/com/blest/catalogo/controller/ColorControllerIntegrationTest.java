package com.blest.catalogo.controller;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
 * Los colores de punta a punta, contra Postgres real. Parten de los 12 colores de la V3.
 * Ver CategoriaControllerIntegrationTest por qué se usan jwt() y @Transactional.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ColorControllerIntegrationTest {

    private static final String URL = "/api/admin/colores";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, String json) throws Exception {
        return mockMvc.perform(pedido.with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private Long idDe(String nombre) {
        return jdbc.queryForObject("SELECT id FROM color WHERE nombre = ?", Long.class, nombre);
    }

    /** Prenda y variante se insertan con SQL: este test no depende de cómo se crean las prendas. */
    private void insertarVariante(Long colorId) {
        Long prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = 'S'), ?, 3)
                """, prendaId, colorId);
    }

    @Test
    void listaLosColoresPorNombreConSuMuestraYSuCantidadDeVariantes() throws Exception {
        insertarVariante(idDe("Negro"));

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(12))
                .andExpect(jsonPath("$[0].nombre").value("Azul")) // ordenados por nombre
                .andExpect(jsonPath("$[?(@.nombre == 'Negro')].hex").value(hasItem("#000000")))
                .andExpect(jsonPath("$[?(@.nombre == 'Negro')].cantidadVariantes").value(hasItem(1)))
                .andExpect(jsonPath("$[?(@.nombre == 'Uva')].cantidadVariantes").value(hasItem(0)));
    }

    @Test
    void creaUnColorConSuMuestra() throws Exception { // CA-7
        enviar(post(URL), """
                {"nombre": "Celeste", "hex": "#a7d8f0"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Celeste"))
                .andExpect(jsonPath("$.hex").value("#A7D8F0"));
    }

    @Test
    void crearSinMuestraDa400() throws Exception { // CA-8
        enviar(post(URL), """
                {"nombre": "Celeste"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.hex").value("La muestra es obligatoria"));
    }

    @Test
    void crearConUnaMuestraInvalidaDa400() throws Exception { // CA-8
        enviar(post(URL), """
                {"nombre": "Celeste", "hex": "celeste"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.hex").value("La muestra tiene que ser un color válido (#RRGGBB)"));
    }

    @Test
    void crearConUnNombreQueYaExisteConOtrasMayusculasDa409() throws Exception { // CA-8
        enviar(post(URL), """
                {"nombre": "BORDÓ", "hex": "#6D1A2B"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe un color con ese nombre"));
    }

    @Test
    void editaElNombreYLaMuestra() throws Exception { // CA-7
        enviar(put(URL + "/" + idDe("Rosa")), """
                {"nombre": "Rosa chicle", "hex": "#FF69B4"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Rosa chicle"))
                .andExpect(jsonPath("$.hex").value("#FF69B4"));
    }

    @Test
    void borraUnColorQueNoSeUsa() throws Exception {
        mockMvc.perform(delete(URL + "/" + idDe("Uva")).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(jsonPath("$.length()").value(11));
    }

    @Test
    void borrarUnColorEnUsoDa409YDiceEnCuantasVariantesEsta() throws Exception { // CA-8
        insertarVariante(idDe("Negro"));
        insertarVariante(idDe("Negro"));

        mockMvc.perform(delete(URL + "/" + idDe("Negro")).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("No se puede borrar: está en 2 variantes"));
    }

    @Test
    void borrarUnColorQueNoExisteDa404() throws Exception {
        mockMvc.perform(delete(URL + "/999999").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe el color"));
    }
}

package com.blest.catalogo.controller;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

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
 * Los talles de punta a punta, contra Postgres real. Parten de los datos iniciales de la V3
 * (S, M, L, XL, Único, 36 ... 46, en ese orden). Ver CategoriaControllerIntegrationTest
 * por qué se usan jwt() y @Transactional.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class TalleControllerIntegrationTest {

    private static final String URL = "/api/admin/talles";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, String json) throws Exception {
        return mockMvc.perform(pedido.with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private Long idDe(String nombre) {
        return jdbc.queryForObject("SELECT id FROM talle WHERE nombre = ?", Long.class, nombre);
    }

    private List<Long> idsEnOrden() {
        return jdbc.queryForList("SELECT id FROM talle ORDER BY orden", Long.class);
    }

    /** Prenda y variante se insertan con SQL: este test no depende de cómo se crean las prendas. */
    private void insertarVariante(Long talleId) {
        Long prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, ?, (SELECT id FROM color WHERE nombre = 'Negro'), 3)
                """, prendaId, talleId);
    }

    @Test
    void listaLosTallesEnSuOrdenConSuCantidadDeVariantes() throws Exception { // CA-5
        insertarVariante(idDe("M"));

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(11))
                .andExpect(jsonPath("$[0].nombre").value("S"))
                .andExpect(jsonPath("$[1].nombre").value("M"))
                .andExpect(jsonPath("$[10].nombre").value("46"))
                .andExpect(jsonPath("$[?(@.nombre == 'M')].cantidadVariantes").value(hasItem(1)))
                .andExpect(jsonPath("$[?(@.nombre == 'S')].cantidadVariantes").value(hasItem(0)));
    }

    @Test
    void creaUnTalleAlFinal() throws Exception {
        enviar(post(URL), """
                {"nombre": "XXL"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("XXL"))
                .andExpect(jsonPath("$.orden").value(12));
    }

    @Test
    void crearConUnNombreQueYaExisteConOtrasMayusculasDa409() throws Exception { // CA-6
        enviar(post(URL), """
                {"nombre": "único"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe un talle con ese nombre"));
    }

    @Test
    void renombraUnTalle() throws Exception {
        enviar(put(URL + "/" + idDe("Único")), """
                {"nombre": "Talle único"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Talle único"));
    }

    @Test
    void reordenaLosTalles() throws Exception { // CA-6
        List<Long> ids = new ArrayList<>(idsEnOrden());
        ids.add(0, ids.remove(ids.size() - 1)); // el último (46) pasa a ser el primero
        String lista = ids.stream().map(String::valueOf).collect(Collectors.joining(","));

        enviar(put(URL + "/orden"), "{\"ids\": [" + lista + "]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nombre").value("46"))
                .andExpect(jsonPath("$[0].orden").value(1))
                .andExpect(jsonPath("$[1].nombre").value("S"))
                .andExpect(jsonPath("$[1].orden").value(2));
    }

    @Test
    void reordenarConUnaListaIncompletaDa409() throws Exception {
        enviar(put(URL + "/orden"), "{\"ids\": [" + idDe("M") + ", " + idDe("S") + "]}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "La lista de talles cambió. Recargá la pantalla y probá de nuevo."));
    }

    @Test
    void reordenarSinIdsDa400() throws Exception {
        enviar(put(URL + "/orden"), """
                {"ids": []}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.ids").value("La lista de talles es obligatoria"));
    }

    @Test
    void borraUnTalleQueNoSeUsa() throws Exception {
        mockMvc.perform(delete(URL + "/" + idDe("46")).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(jsonPath("$.length()").value(10));
    }

    @Test
    void borrarUnTalleEnUsoDa409YDiceEnCuantasVariantesEsta() throws Exception { // CA-6
        insertarVariante(idDe("S"));

        mockMvc.perform(delete(URL + "/" + idDe("S")).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("No se puede borrar: está en 1 variante"));
    }

    @Test
    void borrarUnTalleQueNoExisteDa404() throws Exception {
        mockMvc.perform(delete(URL + "/999999").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe el talle"));
    }
}

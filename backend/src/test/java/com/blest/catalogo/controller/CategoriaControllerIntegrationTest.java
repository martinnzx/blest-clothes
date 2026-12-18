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
 * Las categorías de punta a punta: pedido HTTP → controller → service → Postgres real.
 * Parten de los datos iniciales de la V3 (Tops, Jeans, Bodys...).
 *
 * jwt() le pone al pedido una pulsera de prueba ya validada, sin fabricar un token de verdad:
 * las reglas del portero ya las prueba SeguridadIntegrationTest.
 * @Transactional deshace al final de cada test lo que se creó, renombró o borró.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CategoriaControllerIntegrationTest {

    private static final String URL = "/api/admin/categorias";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, String json) throws Exception {
        return mockMvc.perform(pedido.with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private Long idDe(String nombre) {
        return jdbc.queryForObject("SELECT id FROM categoria WHERE nombre = ?", Long.class, nombre);
    }

    /** La prenda se inserta con SQL: este test es de categorías y no depende de cómo se crean las prendas. */
    private void insertarPrenda(Long categoriaId) {
        jdbc.update("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, ?, now(), now())
                """, categoriaId);
    }

    @Test
    void sinPulseraDa401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void listaLasCategoriasConSuCantidadDePrendas() throws Exception { // CA-1
        insertarPrenda(idDe("Tops"));

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andExpect(jsonPath("$[0].nombre").value("Bodys")) // ordenadas por nombre
                .andExpect(jsonPath("$[?(@.nombre == 'Tops')].cantidadPrendas").value(hasItem(1)))
                .andExpect(jsonPath("$[?(@.nombre == 'Jeans')].cantidadPrendas").value(hasItem(0)));
    }

    @Test
    void creaUnaCategoria() throws Exception { // CA-2
        enviar(post(URL), """
                {"nombre": "Remeras"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nombre").value("Remeras"))
                .andExpect(jsonPath("$.cantidadPrendas").value(0));
    }

    @Test
    void crearConUnNombreQueYaExisteConOtrasMayusculasDa409() throws Exception { // CA-2
        enviar(post(URL), """
                {"nombre": "TOPS"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe una categoría con ese nombre"));
    }

    @Test
    void crearSinNombreDa400ConElErrorDelCampo() throws Exception {
        enviar(post(URL), """
                {"nombre": "  "}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").value("El nombre es obligatorio"));
    }

    @Test
    void renombraUnaCategoria() throws Exception { // CA-3
        enviar(put(URL + "/" + idDe("Tops")), """
                {"nombre": "Remeras y tops"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Remeras y tops"));
    }

    @Test
    void renombrarCambiandoSoloLasMayusculasDeSuPropioNombreSePuede() throws Exception {
        enviar(put(URL + "/" + idDe("Tops")), """
                {"nombre": "TOPS"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("TOPS"));
    }

    @Test
    void renombrarUnaCategoriaQueNoExisteDa404() throws Exception {
        enviar(put(URL + "/999999"), """
                {"nombre": "Remeras"}
                """)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe la categoría"));
    }

    @Test
    void borraUnaCategoriaSinPrendas() throws Exception { // CA-4
        mockMvc.perform(delete(URL + "/" + idDe("Bodys")).with(jwt()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(jsonPath("$.length()").value(7));
    }

    @Test
    void borrarUnaCategoriaConPrendasDa409YDiceCuantasTiene() throws Exception { // CA-4
        Long tops = idDe("Tops");
        insertarPrenda(tops);
        insertarPrenda(tops);

        mockMvc.perform(delete(URL + "/" + tops).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("No se puede borrar: tiene 2 prendas"));
    }
}

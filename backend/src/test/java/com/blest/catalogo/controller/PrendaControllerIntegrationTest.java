package com.blest.catalogo.controller;

import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
 * Alta, detalle y edición de prendas de punta a punta, contra Postgres real (CA-9 a CA-11).
 * Ver CategoriaControllerIntegrationTest por qué se usan jwt() y @Transactional.
 * Las fechas exactas las prueba PrendaServiceTest con un reloj fijo; acá se usa el reloj real.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PrendaControllerIntegrationTest {

    private static final String URL = "/api/admin/prendas";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions enviar(MockHttpServletRequestBuilder pedido, String json) throws Exception {
        return mockMvc.perform(pedido.with(jwt()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private Long idDe(String tabla, String nombre) {
        return jdbc.queryForObject("SELECT id FROM " + tabla + " WHERE nombre = ?", Long.class, nombre);
    }

    /** Un JSON de prenda válido, con la categoría Tops. */
    private String prenda(String nombre, String precio) {
        return """
                {"nombre": "%s", "descripcion": "Morley de algodón", "precio": %s, "categoriaId": %d}
                """.formatted(nombre, precio, idDe("categoria", "Tops"));
    }

    private Long crearTopMorley() {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top morley', 18000, ?, now(), now())
                RETURNING id
                """, Long.class, idDe("categoria", "Tops"));
    }

    // ---- Crear (CA-9) ----

    @Test
    void creaUnaPrendaInactivaYDevuelveSuDireccion() throws Exception {
        enviar(post(URL), prenda("Top morley", "18000"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", matchesPattern(".*" + URL + "/\\d+")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nombre").value("Top morley"))
                .andExpect(jsonPath("$.descripcion").value("Morley de algodón"))
                .andExpect(jsonPath("$.precio").value(18000))
                .andExpect(jsonPath("$.categoria.nombre").value("Tops"))
                .andExpect(jsonPath("$.activa").value(false))
                .andExpect(jsonPath("$.creadoEn").isNotEmpty())
                .andExpect(jsonPath("$.variantes").isEmpty())
                .andExpect(jsonPath("$.fotos").isEmpty());
    }

    @Test
    void crearConUnaCategoriaQueNoExisteDa409() throws Exception {
        enviar(post(URL), """
                {"nombre": "Top", "precio": 1000, "categoriaId": 999999}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "La categoría elegida ya no existe. Recargá la pantalla y elegí otra."));
    }

    // ---- Validaciones (CA-10) ----

    @Test
    void sinLosDatosObligatoriosDa400ConCadaCampoMarcado() throws Exception {
        enviar(post(URL), """
                {"nombre": " "}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").value("El nombre es obligatorio"))
                .andExpect(jsonPath("$.errores.precio").value("El precio es obligatorio"))
                .andExpect(jsonPath("$.errores.categoriaId").value("La categoría es obligatoria"));
    }

    @Test
    void unNombreDeMasDe100CaracteresDa400() throws Exception {
        enviar(post(URL), prenda("x".repeat(101), "1000"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").value("El nombre puede tener hasta 100 caracteres"));
    }

    @Test
    void unPrecioCeroONegativoDa400() throws Exception {
        enviar(post(URL), prenda("Top", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.precio").value("El precio tiene que ser mayor que 0"));
        enviar(post(URL), prenda("Top", "-500"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.precio").value("El precio tiene que ser mayor que 0"));
    }

    @Test
    void unPrecioConDecimalesDa400() throws Exception {
        enviar(post(URL), prenda("Top", "1500.5"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.precio").value("El precio tiene que ser un número entero"));
    }

    // ---- Detalle ----

    @Test
    void elDetalleTraeLosDatosLasVariantesEnOrdenYLasFotos() throws Exception {
        Long id = crearTopMorley();
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock) VALUES
                    (?, ?, ?, 0),
                    (?, ?, ?, 3)
                """, id, idDe("talle", "M"), idDe("color", "Negro"), id, idDe("talle", "S"), idDe("color", "Negro"));
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'foto-frente', 1)", id);

        mockMvc.perform(get(URL + "/" + id).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Top morley"))
                .andExpect(jsonPath("$.variantes.length()").value(2))
                .andExpect(jsonPath("$.variantes[0].talle.nombre").value("S"))
                .andExpect(jsonPath("$.variantes[0].color.hex").value("#000000"))
                .andExpect(jsonPath("$.variantes[0].stock").value(3))
                .andExpect(jsonPath("$.variantes[1].talle.nombre").value("M"))
                .andExpect(jsonPath("$.fotos[0].url").value("/api/public/fotos/foto-frente.jpg"))
                .andExpect(jsonPath("$.fotos[0].urlMiniatura").value("/api/public/fotos/foto-frente-min.jpg"));
    }

    @Test
    void elDetalleDeUnaPrendaQueNoExisteDa404() throws Exception {
        mockMvc.perform(get(URL + "/999999").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe la prenda"));
    }

    // ---- Editar (CA-11) ----

    @Test
    void editaLosDatosDeLaPrenda() throws Exception {
        Long id = crearTopMorley();

        enviar(put(URL + "/" + id), """
                {"nombre": "Body morley", "precio": 21000, "categoriaId": %d}
                """.formatted(idDe("categoria", "Bodys")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Body morley"))
                .andExpect(jsonPath("$.descripcion").doesNotExist())
                .andExpect(jsonPath("$.precio").value(21000))
                .andExpect(jsonPath("$.categoria.nombre").value("Bodys"));

        mockMvc.perform(get(URL + "/" + id).with(jwt())) // quedó guardado
                .andExpect(jsonPath("$.nombre").value("Body morley"));
    }

    @Test
    void editarUnaPrendaQueNoExisteDa404() throws Exception {
        enviar(put(URL + "/999999"), prenda("Top", "1000"))
                .andExpect(status().isNotFound());
    }

    @Test
    void sinPulseraDa401() throws Exception {
        mockMvc.perform(get(URL + "/1")).andExpect(status().isUnauthorized());
    }
}

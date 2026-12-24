package com.blest.catalogo.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;

/**
 * El inicio del catálogo contra Postgres real y sin token (HU-2 del rediseño visual). Todos los pedidos van sin
 * token: que respondan 200 ya prueba que es público.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class InicioPublicoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    /** Una prenda dada de alta el día "dia" de diciembre de 2026, con una foto y una variante con ese stock. */
    private Long prenda(String nombre, String categoria, boolean activa, int dia, String foto, int stock) {
        String fecha = "2026-12-%02dT12:00:00Z".formatted(dia);
        Long id = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, 10000, (SELECT id FROM categoria WHERE nombre = ?), ?, ?::timestamptz, ?::timestamptz)
                RETURNING id
                """, Long.class, nombre, categoria, activa, fecha, fecha);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, ?, 1)", id, foto);
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = 'M'), (SELECT id FROM color WHERE nombre = 'Negro'), ?)
                """, id, stock);
        return id;
    }

    private ResultActions inicio() throws Exception {
        return mockMvc.perform(get("/api/public/inicio")).andExpect(status().isOk());
    }

    private static String mediana(String clave) {
        return "/api/public/fotos/" + clave + "-med.jpg";
    }

    @Test
    void lasCategoriasVanDeMasAMenosPrendasActivasYSiEmpatanPorNombre() throws Exception { // RN-2
        prenda("Vestido 1", "Vestidos", true, 1, "v1", 1);
        prenda("Top 1", "Tops", true, 2, "t1", 1);
        prenda("Jean 1", "Jeans", true, 3, "j1", 1);
        prenda("Jean 2", "Jeans", true, 4, "j2", 1);
        prenda("Short 1", "Shorts", true, 5, "s1", 1);
        prenda("Short 2", "Shorts", false, 6, "s2", 1); // las inactivas no suman
        prenda("Short 3", "Shorts", false, 7, "s3", 1);

        inicio().andExpect(jsonPath("$.categorias[*].nombre").value(contains("Jeans", "Shorts", "Tops", "Vestidos")));
    }

    @Test
    void cadaCategoriaLlevaLaFotoDeSuPrendaActivaMasNuevaConStock() throws Exception { // RN-3
        prenda("Vieja con stock", "Tops", true, 1, "vieja", 3);
        Long elegida = prenda("Nueva con stock", "Tops", true, 5, "nueva", 1);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'nueva-espalda', 2)", elegida);
        prenda("Más nueva sin stock", "Tops", true, 9, "agotada", 0);
        prenda("La más nueva, inactiva", "Tops", false, 12, "inactiva", 5);

        inicio()
                .andExpect(jsonPath("$.categorias", hasSize(1)))
                .andExpect(jsonPath("$.categorias[0].id").isNumber())
                .andExpect(jsonPath("$.categorias[0].fotoUrl").value(mediana("nueva")));
    }

    @Test
    void laFotoEsLaPrincipalAunqueSeHayaCargadoDespues() throws Exception { // RN-3: la de orden más bajo
        Long id = prenda("Top", "Tops", true, 1, "cargada-primero", 1);
        jdbc.update("UPDATE foto_prenda SET orden = 2 WHERE prenda_id = ?", id);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'principal', 1)", id);

        inicio().andExpect(jsonPath("$.categorias[0].fotoUrl").value(mediana("principal")));
    }

    @Test
    void siTodasEstanSinStockUsaLaMasNueva() throws Exception { // RN-3
        prenda("Vieja", "Tops", true, 1, "vieja", 0);
        prenda("Nueva", "Tops", true, 5, "nueva", 0);

        inicio().andExpect(jsonPath("$.categorias[0].fotoUrl").value(mediana("nueva")));
    }

    @Test
    void lasRecienLlegadasSonCincoLasMasNuevasConLasSinStockAlFinal() throws Exception { // CA-11
        prenda("Prenda 1", "Tops", true, 1, "p1", 1);
        prenda("Prenda 2", "Jeans", true, 2, "p2", 1);
        prenda("Prenda 3", "Tops", true, 3, "p3", 1);
        prenda("Prenda 4", "Tops", true, 4, "p4", 1);
        prenda("Agotada", "Tops", true, 20, "agotada", 0);
        prenda("Inactiva", "Tops", false, 25, "inactiva", 1);

        inicio()
                .andExpect(jsonPath("$.recienLlegadas[*].nombre").value(
                        contains("Prenda 4", "Prenda 3", "Prenda 2", "Prenda 1", "Agotada")))
                .andExpect(jsonPath("$.recienLlegadas[*].sinStock").value(contains(false, false, false, false, true)))
                .andExpect(jsonPath("$.recienLlegadas[0].portadaUrl").value(mediana("p4")))
                .andExpect(jsonPath("$.recienLlegadas[0].precio").value(10000));

        prenda("Prenda 5", "Tops", true, 5, "p5", 1);
        inicio().andExpect(jsonPath("$.recienLlegadas[*].nombre").value(
                contains("Prenda 5", "Prenda 4", "Prenda 3", "Prenda 2", "Prenda 1")));
    }

    @Test
    void sinPrendasActivasDevuelveListasVacias() throws Exception { // CA-13
        prenda("Inactiva", "Tops", false, 1, "inactiva", 1);

        inicio()
                .andExpect(jsonPath("$.categorias").value(empty()))
                .andExpect(jsonPath("$.recienLlegadas").value(empty()));
    }

    @Test
    void noMuestraElNumeroDeStock() throws Exception { // RN-4
        prenda("Top", "Tops", true, 1, "top", 987654);

        String json = inicio().andReturn().getResponse().getContentAsString();

        assertThat(json).doesNotContain("987654").doesNotContain("\"stock\"");
    }
}

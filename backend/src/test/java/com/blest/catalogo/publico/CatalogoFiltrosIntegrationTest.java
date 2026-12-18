package com.blest.catalogo.publico;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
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

/** Las opciones de filtro del catálogo público, sin token (CA-6, CA-7, RN-5). */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CatalogoFiltrosIntegrationTest {

    private static final String URL = "/api/public/filtros";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private Long prenda(String nombre, String categoria, boolean activa) {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, 10000, (SELECT id FROM categoria WHERE nombre = ?), ?, now(), now())
                RETURNING id
                """, Long.class, nombre, categoria, activa);
    }

    private void variante(Long prendaId, String talle, String color, int stock) {
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = ?), (SELECT id FROM color WHERE nombre = ?), ?)
                """, prendaId, talle, color, stock);
    }

    @Test
    void sinPrendasActivasNoHayNadaParaFiltrar() throws Exception {
        mockMvc.perform(get(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categorias").value(empty()))
                .andExpect(jsonPath("$.talles").value(empty()))
                .andExpect(jsonPath("$.colores").value(empty()));
    }

    @Test
    void soloOfreceLoQueDevuelveAlgunaPrenda() throws Exception {
        Long top = prenda("Top morley", "Tops", true);
        variante(top, "L", "Negro", 3);
        variante(top, "S", "Blanco", 0); // S y Blanco solo están agotados: no se ofrecen
        variante(top, "M", "Negro", 1);
        Long vestido = prenda("Vestido lino", "Vestidos", true);
        variante(vestido, "XL", "Rojo", 0); // activa pero sin stock: su categoría sí sale
        Long jean = prenda("Jean mom", "Jeans", false);
        variante(jean, "42", "Azul", 5); // inactiva: no sale nada de ella

        mockMvc.perform(get(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categorias[*].nombre").value(contains("Tops", "Vestidos")))
                .andExpect(jsonPath("$.talles[*].nombre").value(contains("M", "L"))) // en su orden, no por nombre
                .andExpect(jsonPath("$.colores[*].nombre").value(contains("Negro")))
                .andExpect(jsonPath("$.colores[0].muestra").isNotEmpty());
    }
}

package com.blest.catalogo.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.jayway.jsonpath.JsonPath;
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
 * La grilla del catálogo público con sus filtros, contra Postgres real y sin token (HU-003.1, HU-003.2).
 * Las prendas se insertan con SQL para fijar su fecha de alta (el orden por defecto).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CatalogoListadoIntegrationTest {

    private static final String URL = "/api/public/prendas";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    /** Una prenda dada de alta el día "dia" de diciembre de 2026: cuanto más alto, más nueva. */
    private Long prenda(String nombre, String categoria, boolean activa, int dia) {
        String fecha = "2026-12-%02dT12:00:00Z".formatted(dia);
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, 10000, (SELECT id FROM categoria WHERE nombre = ?), ?, ?::timestamptz, ?::timestamptz)
                RETURNING id
                """, Long.class, nombre, categoria, activa, fecha, fecha);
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

    private Long talle(String nombre) {
        return jdbc.queryForObject("SELECT id FROM talle WHERE nombre = ?", Long.class, nombre);
    }

    private Long color(String nombre) {
        return jdbc.queryForObject("SELECT id FROM color WHERE nombre = ?", Long.class, nombre);
    }

    private ResultActions listar(String parametros) throws Exception {
        return mockMvc.perform(get(URL + parametros)).andExpect(status().isOk());
    }

    @Test
    void muestraSoloLasActivasLasMasNuevasPrimeroConSuPortada() throws Exception { // CA-1, CA-4, CA-12, RN-1
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "M", "Negro", 3);
        foto(top, "top-espalda", 2);
        foto(top, "top-frente", 1);
        Long vestido = prenda("Vestido lino", "Vestidos", true, 12);
        variante(vestido, "M", "Negro", 0);
        prenda("Jean mom", "Jeans", false, 15); // inactiva: no sale, aunque sea la más nueva

        Long remera = prenda("Remera básica", "Tops", true, 8);
        variante(remera, "S", "Blanco", 1);

        // El vestido es el más nuevo, pero no tiene stock: va al final (RN-3)
        listar("")
                .andExpect(jsonPath("$.totalElementos").value(3))
                .andExpect(jsonPath("$.tamanio").value(12))
                .andExpect(jsonPath("$.contenido[*].nombre").value(
                        contains("Top morley", "Remera básica", "Vestido lino")))
                .andExpect(jsonPath("$.contenido[*].sinStock").value(contains(false, false, true)))
                .andExpect(jsonPath("$.contenido[0].precio").value(10000))
                .andExpect(jsonPath("$.contenido[0].portadaUrl").value("/api/public/fotos/top-frente-min.jpg"));
    }

    @Test
    void ordenaPorPrecioConLasSinStockSiempreAlFinal() throws Exception { // CA-13, RN-3
        Long cara = prendaConPrecio("Campera cuero", 50000, 1);
        variante(cara, "M", "Negro", 1);
        Long barata = prendaConPrecio("Top básico", 8000, 2);
        variante(barata, "M", "Negro", 1);
        Long media = prendaConPrecio("Jean mom", 25000, 3);
        variante(media, "M", "Negro", 1);
        Long agotadaBarata = prendaConPrecio("Musculosa", 5000, 4);
        variante(agotadaBarata, "M", "Negro", 0);

        listar("?orden=precio-asc").andExpect(jsonPath("$.contenido[*].nombre").value(
                contains("Top básico", "Jean mom", "Campera cuero", "Musculosa")));
        listar("?orden=precio-desc").andExpect(jsonPath("$.contenido[*].nombre").value(
                contains("Campera cuero", "Jean mom", "Top básico", "Musculosa")));
        listar("?orden=nuevas").andExpect(jsonPath("$.contenido[*].nombre").value(
                contains("Jean mom", "Top básico", "Campera cuero", "Musculosa")));
    }

    @Test
    void conPreciosIgualesLaPaginacionNoRepiteNiSalteaPrendas() throws Exception { // desempate por id
        for (int i = 1; i <= 15; i++) {
            Long id = prendaConPrecio("Prenda " + i, 10000, 1); // mismo precio y misma fecha
            variante(id, "M", "Negro", i % 3 == 0 ? 0 : 1);
        }

        List<String> pagina0 = JsonPath.read(listar("?orden=precio-asc").andReturn().getResponse()
                .getContentAsString(), "$.contenido[*].nombre");
        List<String> pagina1 = JsonPath.read(listar("?orden=precio-asc&page=1").andReturn().getResponse()
                .getContentAsString(), "$.contenido[*].nombre");

        Set<String> todas = new HashSet<>(pagina0);
        todas.addAll(pagina1);
        assertThat(pagina0).hasSize(12);
        assertThat(pagina1).hasSize(3);
        assertThat(todas).hasSize(15);
    }

    @Test
    void unOrdenDesconocidoDa400() throws Exception {
        mockMvc.perform(get(URL + "?orden=baratas")).andExpect(status().isBadRequest());
    }

    private Long prendaConPrecio(String nombre, int precio, int dia) {
        Long id = prenda(nombre, "Tops", true, dia);
        jdbc.update("UPDATE prenda SET precio = ? WHERE id = ?", precio, id);
        return id;
    }

    @Test
    void elJsonNuncaTraeElStockNiDatosInternos() throws Exception { // RN-2
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "M", "Negro", 7);

        String json = listar("").andReturn().getResponse().getContentAsString();

        assertThat(json).doesNotContain("\"stock\"", "stockTotal", "\"activa\"", "creadoEn", "actualizadoEn");
    }

    @Test
    void talleYColorTienenQueEstarEnLaMismaVarianteConStock() throws Exception { // CA-8, RN-5
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "M", "Negro", 0); // M negro está agotado...
        variante(top, "L", "Negro", 2); // ...hay negro, pero en L
        variante(top, "M", "Blanco", 1); // ...y hay M, pero en blanco
        Long remera = prenda("Remera básica", "Tops", true, 11);
        variante(remera, "M", "Negro", 4);

        listar("?talleId=" + talle("M") + "&colorId=" + color("Negro"))
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Remera básica")));
        listar("?colorId=" + color("Negro"))
                .andExpect(jsonPath("$.contenido[*].nombre").value(containsInAnyOrder("Top morley", "Remera básica")));
    }

    @Test
    void variosTallesSeCombinanConO() throws Exception { // CA-7
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "S", "Negro", 1);
        Long remera = prenda("Remera básica", "Tops", true, 11);
        variante(remera, "L", "Negro", 1);
        Long musculosa = prenda("Musculosa", "Tops", true, 12);
        variante(musculosa, "M", "Negro", 1);

        listar("?talleId=" + talle("S") + "&talleId=" + talle("L"))
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Remera básica", "Top morley")));
    }

    @Test
    void unaPrendaSinStockNoSaleAlFiltrarPorTalle() throws Exception { // RN-5
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "M", "Negro", 0);

        listar("?talleId=" + talle("M")).andExpect(jsonPath("$.contenido").value(empty()));
        listar("").andExpect(jsonPath("$.contenido[*].nombre").value(contains("Top morley")));
    }

    @Test
    void laBusquedaIgnoraTildesYSeCombinaConLaCategoria() throws Exception { // CA-9, CA-10, RN-6
        prenda("Camperón de jean", "Buzos y camperas", true, 10);
        prenda("Camperón engomado", "Jeans", true, 11);
        prenda("Buzo liso", "Buzos y camperas", true, 12);
        Long categoria = jdbc.queryForObject("SELECT id FROM categoria WHERE nombre = 'Buzos y camperas'", Long.class);

        listar("?q=CAMPERON").andExpect(jsonPath("$.totalElementos").value(2));
        listar("?q=camperon&categoriaId=" + categoria)
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Camperón de jean")));
    }

    @Test
    void lasPaginasSonDe12YNoSePuedenAgrandar() throws Exception { // CA-3, RN-7
        for (int dia = 1; dia <= 13; dia++) {
            prenda("Prenda " + dia, "Tops", true, dia);
        }

        listar("?size=50")
                .andExpect(jsonPath("$.contenido.length()").value(12))
                .andExpect(jsonPath("$.totalElementos").value(13))
                .andExpect(jsonPath("$.ultima").value(false));
        listar("?page=1")
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Prenda 1")))
                .andExpect(jsonPath("$.ultima").value(true));
    }
}

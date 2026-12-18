package com.blest.catalogo.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManagerFactory;

import com.blest.TestcontainersConfiguration;

/**
 * El listado de prendas de punta a punta, contra Postgres real (CA-28 a CA-31).
 * Las prendas se insertan con SQL para poder fijar su fecha de modificación (el orden del listado).
 * Ver CategoriaControllerIntegrationTest por qué se usan jwt() y @Transactional.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ListadoPrendasIntegrationTest {

    private static final String URL = "/api/admin/prendas";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    /** Una prenda modificada por última vez el día "dia" de diciembre de 2026: cuanto más alto, más nueva. */
    private Long prenda(String nombre, String categoria, boolean activa, int dia) {
        String fecha = "2026-12-%02dT12:00:00Z".formatted(dia);
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, 10000, (SELECT id FROM categoria WHERE nombre = ?), ?, ?::timestamptz, ?::timestamptz)
                RETURNING id
                """, Long.class, nombre, categoria, activa, fecha, fecha);
    }

    private void variante(Long prendaId, String talle, int stock) {
        jdbc.update("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = ?), (SELECT id FROM color WHERE nombre = 'Negro'), ?)
                """, prendaId, talle, stock);
    }

    private void foto(Long prendaId, String clave, int orden) {
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, ?, ?)", prendaId, clave, orden);
    }

    private ResultActions listar(String parametros) throws Exception {
        return mockMvc.perform(get(URL + parametros).with(jwt())).andExpect(status().isOk());
    }

    @Test
    void muestraLasTarjetasConPortadaYStockTotalLasMasRecientesPrimero() throws Exception { // CA-28
        Long top = prenda("Top morley", "Tops", true, 10);
        variante(top, "S", 3);
        variante(top, "M", 5);
        foto(top, "top-espalda", 2);
        foto(top, "top-frente", 1);
        prenda("Jean mom", "Jeans", false, 12);   // la más nueva, sin variantes ni fotos
        prenda("Vestido lino", "Vestidos", true, 5); // la más vieja

        listar("")
                .andExpect(jsonPath("$.totalElementos").value(3))
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Jean mom", "Top morley", "Vestido lino")))
                .andExpect(jsonPath("$.contenido[1].categoria").value("Tops"))
                .andExpect(jsonPath("$.contenido[1].precio").value(10000))
                .andExpect(jsonPath("$.contenido[1].activa").value(true))
                .andExpect(jsonPath("$.contenido[1].stockTotal").value(8))
                .andExpect(jsonPath("$.contenido[1].portadaUrl").value("/api/public/fotos/top-frente-min.jpg"))
                .andExpect(jsonPath("$.contenido[0].stockTotal").value(0))
                .andExpect(jsonPath("$.contenido[0].portadaUrl").value(nullValue()));
    }

    @Test
    void buscaSinImportarMayusculasNiTildes() throws Exception { // CA-29
        prenda("Camperón de cuero", "Buzos y camperas", true, 1);
        prenda("Campera de jean", "Buzos y camperas", true, 2);
        prenda("Top morley", "Tops", true, 3);

        listar("?q=camperon")
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Camperón de cuero")));
        listar("?q=CAMPERÓN")
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Camperón de cuero")));
        listar("?q=camper")
                .andExpect(jsonPath("$.totalElementos").value(2));
    }

    @Test
    void losComodinesDelLikeSeBuscanTalCual() throws Exception {
        prenda("Top morley", "Tops", true, 1);

        listar("?q=%25").andExpect(jsonPath("$.totalElementos").value(0)); // "%"
        listar("?q=_").andExpect(jsonPath("$.totalElementos").value(0));
    }

    @Test
    void losFiltrosSeCombinanConLaBusqueda() throws Exception { // CA-30
        prenda("Top morley negro", "Tops", true, 1);
        prenda("Top morley blanco", "Tops", false, 2);
        prenda("Body morley", "Bodys", true, 3);
        Long tops = jdbc.queryForObject("SELECT id FROM categoria WHERE nombre = 'Tops'", Long.class);

        listar("?categoriaId=" + tops)
                .andExpect(jsonPath("$.totalElementos").value(2));
        listar("?activa=false")
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Top morley blanco")));
        listar("?q=morley&categoriaId=" + tops + "&activa=true")
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Top morley negro")));
    }

    @Test
    void paginaDeA20YAvisaCuandoEsLaUltima() throws Exception { // CA-31
        for (int i = 1; i <= 25; i++) {
            prenda("Prenda " + i, "Tops", true, 1);
        }

        listar("")
                .andExpect(jsonPath("$.contenido.length()").value(20))
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamanio").value(20))
                .andExpect(jsonPath("$.totalElementos").value(25))
                .andExpect(jsonPath("$.ultima").value(false));
        listar("?page=1")
                .andExpect(jsonPath("$.contenido.length()").value(5))
                .andExpect(jsonPath("$.ultima").value(true));
    }

    @Test
    void nadiePuedePedirMasDe50PorPagina() throws Exception {
        listar("?size=1000")
                .andExpect(jsonPath("$.tamanio").value(50));
    }

    @Test
    void elOrdenNoSePuedeCambiarDesdeAfuera() throws Exception {
        prenda("Vieja", "Tops", true, 1);
        prenda("Nueva", "Tops", true, 2);

        listar("?sort=nombre,asc") // se ignora: siempre las más recientes primero
                .andExpect(jsonPath("$.contenido[*].nombre").value(contains("Nueva", "Vieja")));
    }

    @Test
    void dosFotosConElMismoOrdenNoRompenElListado() throws Exception { // hallazgo del code review
        Long top = prenda("Top con dos portadas", "Tops", true, 1);
        foto(top, "portada-a", 1);
        foto(top, "portada-b", 1); // no debería pasar (el bloqueo lo evita), pero si pasa, el listado sigue andando

        listar("")
                .andExpect(jsonPath("$.contenido[0].portadaUrl").value("/api/public/fotos/portada-a-min.jpg"));
    }

    @Test
    void siempreSonLasMismasConsultasSinImportarCuantasPrendasHaya() throws Exception { // sin N+1
        for (int i = 1; i <= 5; i++) {
            Long id = prenda("Prenda " + i, "Tops", true, i);
            variante(id, "S", i);
            foto(id, "foto-" + i, 1);
        }
        Statistics estadisticas = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
        estadisticas.clear();
        try {
            listar("").andExpect(jsonPath("$.contenido.length()").value(5));

            // La página (con su categoría), el stock y las portadas. El total no hace falta pedirlo:
            // la primera página trajo menos de 20, así que Spring ya sabe que son 5.
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(3);
        } finally {
            estadisticas.setStatisticsEnabled(false);
        }
    }
}

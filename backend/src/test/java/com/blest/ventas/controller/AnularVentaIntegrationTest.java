package com.blest.ventas.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;
import com.blest.shared.ZonaNegocio;

/**
 * Anulación de ventas y protección contra borrado de prendas y variantes vendidas contra Postgres
 * real (CA-21 a CA-24, RN-7).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class AnularVentaIntegrationTest {

    private static final String URL = "/api/admin/ventas";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager em;

    @Autowired
    private Clock clock;

    private LocalDate hoy() {
        return ZonaNegocio.hoy(clock);
    }

    private Long idDe(String tabla, String nombre) {
        return jdbc.queryForObject("SELECT id FROM " + tabla + " WHERE nombre = ?", Long.class, nombre);
    }

    private Long crearPrenda(String nombre, int precio) {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES (?, ?, ?, now() - interval '1 day', now() - interval '1 day')
                RETURNING id
                """, Long.class, nombre, precio, idDe("categoria", "Tops"));
    }

    private Long crearVariante(Long prendaId, String talle, String color, int stock) {
        return jdbc.queryForObject("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, ?, ?, ?)
                RETURNING id
                """, Long.class, prendaId, idDe("talle", talle), idDe("color", color), stock);
    }

    private Long registrarVenta(Long varianteId, int cantidad, long total) throws Exception {
        String respuesta = mockMvc.perform(post(URL).with(jwt())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "clave": "%s",
                          "fecha": "%s",
                          "total": %d,
                          "medioPago": "EFECTIVO",
                          "lineas": [{"varianteId": %d, "cantidad": %d}]
                        }
                        """.formatted(UUID.randomUUID(), hoy(), total, varianteId, cantidad)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.valueOf(respuesta.replaceAll("^\\{\"id\":(\\d+),.*$", "$1"));
    }

    private int stockDe(Long varianteId) {
        em.flush();
        return jdbc.queryForObject("SELECT stock FROM variante WHERE id = ?", Integer.class, varianteId);
    }

    @Test
    void anularDevuelveElStockBajaElResumenYMantieneLaVentaEnLaLista() throws Exception { // CA-21
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 5);
        Long ventaId = registrarVenta(varianteId, 2, 36000);
        assertThat(stockDe(varianteId)).isEqualTo(3);

        mockMvc.perform(get(URL + "/resumen?periodo=hoy").with(jwt()))
                .andExpect(jsonPath("$.cantidad").value(1))
                .andExpect(jsonPath("$.total").value(36000));

        // Limpiamos el contexto antes de anular, como pasa entre pedidos HTTP reales
        em.clear();

        mockMvc.perform(post(URL + "/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ventaId))
                .andExpect(jsonPath("$.anuladaEn").isNotEmpty())
                .andExpect(jsonPath("$.lineas[0].prendaId").value(prendaId));

        assertThat(stockDe(varianteId)).isEqualTo(5);

        mockMvc.perform(get(URL + "/resumen?periodo=hoy").with(jwt()))
                .andExpect(jsonPath("$.cantidad").value(0))
                .andExpect(jsonPath("$.total").value(0));

        mockMvc.perform(get(URL + "?periodo=hoy").with(jwt()))
                .andExpect(jsonPath("$.totalElementos").value(1))
                .andExpect(jsonPath("$.contenido[0].id").value(ventaId))
                .andExpect(jsonPath("$.contenido[0].anulada").value(true));
    }

    @Test
    void anularDosVecesDa409YNoVuelveASumarStock() throws Exception { // CA-22
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 5);
        Long ventaId = registrarVenta(varianteId, 2, 36000);
        em.flush();
        em.clear();

        mockMvc.perform(post(URL + "/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isOk());
        assertThat(stockDe(varianteId)).isEqualTo(5);

        mockMvc.perform(post(URL + "/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Esta venta ya está anulada."));
        assertThat(stockDe(varianteId)).isEqualTo(5);
    }

    @Test
    void anularVentaInexistenteDa404() throws Exception {
        mockMvc.perform(post(URL + "/999999/anulacion").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe la venta"));
    }

    @Test
    void noPermiteBorrarPrendaNiQuitarVarianteVendidaInclusoSiLaVentaEstaAnulada() throws Exception { // CA-23, CA-24, RN-7
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long vendidaId = crearVariante(prendaId, "M", "Negro", 5);
        Long nuncaVendidaId = crearVariante(prendaId, "S", "Blanco", 3);
        Long ventaId = registrarVenta(vendidaId, 1, 18000);
        em.flush();
        em.clear();

        // Con la venta activa
        mockMvc.perform(delete("/api/admin/prendas/" + prendaId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Esta prenda tiene ventas, así que no se puede borrar. Dejala inactiva."));

        mockMvc.perform(delete("/api/admin/prendas/" + prendaId + "/variantes/" + vendidaId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Esta variante tiene ventas, así que no se puede quitar. Dejá su stock en 0."));

        // Anulamos la venta: sigue protegiendo prenda y variante vendida (RN-7)
        mockMvc.perform(post(URL + "/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/prendas/" + prendaId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Esta prenda tiene ventas, así que no se puede borrar. Dejala inactiva."));

        mockMvc.perform(delete("/api/admin/prendas/" + prendaId + "/variantes/" + vendidaId).with(jwt()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Esta variante tiene ventas, así que no se puede quitar. Dejá su stock en 0."));

        // Una variante que nunca se vendió se sigue pudiendo quitar
        mockMvc.perform(delete("/api/admin/prendas/" + prendaId + "/variantes/" + nuncaVendidaId).with(jwt()))
                .andExpect(status().isNoContent());
    }

    @Test
    void sinTokenDa401() throws Exception {
        mockMvc.perform(post(URL + "/1/anulacion")).andExpect(status().isUnauthorized());
    }
}

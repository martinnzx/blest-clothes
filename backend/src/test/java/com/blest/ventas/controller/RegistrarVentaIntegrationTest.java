package com.blest.ventas.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.blest.TestcontainersConfiguration;
import com.blest.shared.ZonaNegocio;

/**
 * Registro de ventas de punta a punta contra Postgres real (CA-6, CA-8, CA-10, CA-12 a CA-14,
 * CA-25 y CA-26).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class RegistrarVentaIntegrationTest {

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

    private ResultActions registrar(String json) throws Exception {
        return mockMvc.perform(post(URL).with(jwt())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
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

    private int stockDe(Long varianteId) {
        em.flush();
        return jdbc.queryForObject("SELECT stock FROM variante WHERE id = ?", Integer.class, varianteId);
    }

    @Test
    void registraUnaVentaDevuelve201YDescuentaStock() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'top', 1)", prendaId);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 5);
        UUID clave = UUID.randomUUID();
        LocalDate hoy = hoy();

        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 36000,
                  "medioPago": "EFECTIVO",
                  "lineas": [{"varianteId": %d, "cantidad": 2}]
                }
                """.formatted(clave, hoy, varianteId))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", matchesPattern(".*" + URL + "/\\d+")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.fecha").value(hoy.toString()))
                .andExpect(jsonPath("$.creadoEn").isNotEmpty())
                .andExpect(jsonPath("$.subtotal").value(36000))
                .andExpect(jsonPath("$.total").value(36000))
                .andExpect(jsonPath("$.medioPago").value("EFECTIVO"))
                .andExpect(jsonPath("$.anuladaEn").doesNotExist())
                .andExpect(jsonPath("$.lineas.length()").value(1))
                .andExpect(jsonPath("$.lineas[0].prendaId").value(prendaId))
                .andExpect(jsonPath("$.lineas[0].prenda").value("Top Morley"))
                .andExpect(jsonPath("$.lineas[0].talle").value("M"))
                .andExpect(jsonPath("$.lineas[0].color").value("Negro"))
                .andExpect(jsonPath("$.lineas[0].precioUnitario").value(18000))
                .andExpect(jsonPath("$.lineas[0].cantidad").value(2))
                .andExpect(jsonPath("$.lineas[0].portadaUrl").value("/api/public/fotos/top-min.jpg"));

        assertThat(stockDe(varianteId)).isEqualTo(3);
    }

    @Test
    void permiteTotalDistintoDelSubtotalYMedioPagoOpcionalYFechaAnterior() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long varianteId = crearVariante(prendaId, "S", "Blanco", 4);
        LocalDate ayer = hoy().minusDays(1);

        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 30000,
                  "lineas": [{"varianteId": %d, "cantidad": 2}]
                }
                """.formatted(UUID.randomUUID(), ayer, varianteId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fecha").value(ayer.toString()))
                .andExpect(jsonPath("$.subtotal").value(36000))
                .andExpect(jsonPath("$.total").value(30000))
                .andExpect(jsonPath("$.medioPago").doesNotExist());

        assertThat(stockDe(varianteId)).isEqualTo(2);
    }

    @Test
    void mismaClaveDosVecesDevuelve201Luego200YDescuentaUnaSolaVez() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 5);
        String body = """
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 18000,
                  "medioPago": "TRANSFERENCIA",
                  "lineas": [{"varianteId": %d, "cantidad": 2}]
                }
                """.formatted(UUID.randomUUID(), hoy(), varianteId);

        String primeraRespuesta = registrar(body)
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String segundaRespuesta = registrar(body)
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andReturn().getResponse().getContentAsString();

        assertThat(segundaRespuesta).isEqualTo(primeraRespuesta);
        assertThat(stockDe(varianteId)).isEqualTo(3);
    }

    @Test
    void sinStockEnDosLineasDa409NombraAmbasYNoDescuentaNinguna() throws Exception {
        Long topId = crearPrenda("Top Morley", 18000);
        Long vestidoId = crearPrenda("Vestido Satin", 35000);
        Long vOk = crearVariante(topId, "S", "Blanco", 5);
        Long vFalta1 = crearVariante(topId, "M", "Negro", 1);
        Long vFalta2 = crearVariante(vestidoId, "L", "Rojo", 0);

        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 89000,
                  "lineas": [
                    {"varianteId": %d, "cantidad": 2},
                    {"varianteId": %d, "cantidad": 2},
                    {"varianteId": %d, "cantidad": 1}
                  ]
                }
                """.formatted(UUID.randomUUID(), hoy(), vOk, vFalta1, vFalta2))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Top Morley (M · Negro): quedan 1.")))
                .andExpect(jsonPath("$.detail", containsString("Vestido Satin (L · Rojo): quedan 0.")));

        assertThat(stockDe(vOk)).isEqualTo(5);
        assertThat(stockDe(vFalta1)).isEqualTo(1);
        assertThat(stockDe(vFalta2)).isZero();
    }

    @Test
    void varianteInexistenteDa409() throws Exception {
        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 18000,
                  "lineas": [{"varianteId": 999999, "cantidad": 1}]
                }
                """.formatted(UUID.randomUUID(), hoy()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Una de las prendas elegidas ya no existe. Quitala de la venta y elegila de nuevo."));
    }

    // ---- Validaciones (400) ----

    @Test
    void sinCamposObligatoriosDa400() throws Exception {
        registrar("{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.clave").exists())
                .andExpect(jsonPath("$.errores.fecha").exists())
                .andExpect(jsonPath("$.errores.total").exists())
                .andExpect(jsonPath("$.errores.lineas").exists());
    }

    @Test
    void lineasVaciasOMasDe50Da400() throws Exception {
        registrar("""
                {"clave": "%s", "fecha": "%s", "total": 18000, "lineas": []}
                """.formatted(UUID.randomUUID(), hoy()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.lineas").exists());

        String cincuentaYUna = IntStream.rangeClosed(1, 51)
                .mapToObj(i -> "{\"varianteId\": %d, \"cantidad\": 1}".formatted(i))
                .collect(Collectors.joining(","));
        registrar("""
                {"clave": "%s", "fecha": "%s", "total": 18000, "lineas": [%s]}
                """.formatted(UUID.randomUUID(), hoy(), cincuentaYUna))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.lineas").exists());
    }

    @Test
    void totalInvalidoDa400() throws Exception {
        for (String total : new String[] { "0", "-100", "1500.5", "1000000000000" }) {
            registrar("""
                    {
                      "clave": "%s",
                      "fecha": "%s",
                      "total": %s,
                      "lineas": [{"varianteId": 1, "cantidad": 1}]
                    }
                    """.formatted(UUID.randomUUID(), hoy(), total))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores.total").exists());
        }
    }

    @Test
    void cantidadInvalidaDa400() throws Exception {
        for (String cantidad : new String[] { "0", "-1", "1000", "1.5" }) {
            registrar("""
                    {
                      "clave": "%s",
                      "fecha": "%s",
                      "total": 18000,
                      "lineas": [{"varianteId": 1, "cantidad": %s}]
                    }
                    """.formatted(UUID.randomUUID(), hoy(), cantidad))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errores['lineas[0].cantidad']").exists());
        }
    }

    @Test
    void fechaFuturaDa400() throws Exception {
        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 18000,
                  "lineas": [{"varianteId": 1, "cantidad": 1}]
                }
                """.formatted(UUID.randomUUID(), hoy().plusDays(1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La fecha de la venta no puede ser futura."));
    }

    @Test
    void varianteRepetidaDa400() throws Exception {
        registrar("""
                {
                  "clave": "%s",
                  "fecha": "%s",
                  "total": 36000,
                  "lineas": [
                    {"varianteId": 1, "cantidad": 1},
                    {"varianteId": 1, "cantidad": 2}
                  ]
                }
                """.formatted(UUID.randomUUID(), hoy()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("No se puede repetir la misma combinación en una venta."));
    }

    @Test
    void sinTokenDa401() throws Exception {
        mockMvc.perform(post(URL)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isUnauthorized());
    }
}

package com.blest.dashboard.controller;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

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
import com.blest.ventas.service.Periodo;

/**
 * Endpoint GET /api/admin/dashboard de punta a punta contra Postgres real
 * (CA-4, CA-5, CA-9, CA-11, CA-12, CA-14, CA-15, CA-17, RN-7).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class DashboardIntegrationTest {

    private static final String URL = "/api/admin/dashboard";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private Clock clock;

    private LocalDate hoy() {
        return ZonaNegocio.hoy(clock);
    }

    private Long idDe(String tabla, String nombre) {
        return jdbc.queryForObject("SELECT id FROM " + tabla + " WHERE nombre = ?", Long.class, nombre);
    }

    private Long crearPrenda(String nombre, int precio, boolean activa) {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, activa, creado_en, actualizado_en)
                VALUES (?, ?, ?, ?, now(), now())
                RETURNING id
                """, Long.class, nombre, precio, idDe("categoria", "Tops"), activa);
    }

    private Long crearVariante(Long prendaId, String talle, String color, int stock) {
        return jdbc.queryForObject("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, ?, ?, ?)
                RETURNING id
                """, Long.class, prendaId, idDe("talle", talle), idDe("color", color), stock);
    }

    private void crearFoto(Long prendaId, String clave, int orden) {
        jdbc.update("""
                INSERT INTO foto_prenda (prenda_id, clave, orden)
                VALUES (?, ?, ?)
                """, prendaId, clave, orden);
    }

    private Long insertarVenta(LocalDate fecha, long total, Instant anuladaEn, Long varianteId, int cantidad) {
        Long ventaId = jdbc.queryForObject("""
                INSERT INTO venta (clave, fecha, creado_en, subtotal, total, medio_pago, anulada_en)
                VALUES (?, ?, now(), ?, ?, 'EFECTIVO', ?)
                RETURNING id
                """, Long.class, UUID.randomUUID(), fecha, total, total,
                anuladaEn != null ? java.sql.Timestamp.from(anuladaEn) : null);
        jdbc.update("""
                INSERT INTO detalle_venta (venta_id, variante_id, prenda_nombre, talle_nombre, color_nombre, precio_unitario, cantidad)
                VALUES (?, ?, 'Prenda', 'M', 'Negro', 18000, ?)
                """, ventaId, varianteId, cantidad);
        return ventaId;
    }

    @Test
    void devuelveJsonCompletoConAlertasVentasYMasVendidas() throws Exception {
        Long topId = crearPrenda("Top Morley", 18000, true);
        Long topS = crearVariante(topId, "S", "Negro", 1);
        crearVariante(topId, "M", "Negro", 0);
        crearVariante(topId, "L", "Blanco", 5);
        crearFoto(topId, "foto-top-1", 0);

        Long bodyId = crearPrenda("Body Satin", 24000, false);
        Long bodyS = crearVariante(bodyId, "S", "Negro", 0);

        LocalDate hoy = hoy();
        insertarVenta(hoy, 36000, null, topS, 2);
        insertarVenta(hoy, 24000, null, bodyS, 1);

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertas.length()").value(1))
                .andExpect(jsonPath("$.alertas[0].prendaId").value(topId))
                .andExpect(jsonPath("$.alertas[0].nombre").value("Top Morley"))
                .andExpect(jsonPath("$.alertas[0].portadaUrl").value("/api/public/fotos/foto-top-1-min.jpg"))
                .andExpect(jsonPath("$.alertas[0].variantes.length()").value(2))
                .andExpect(jsonPath("$.alertas[0].variantes[0].talle").value("S"))
                .andExpect(jsonPath("$.alertas[0].variantes[0].color").value("Negro"))
                .andExpect(jsonPath("$.alertas[0].variantes[0].stock").value(1))
                .andExpect(jsonPath("$.alertas[0].variantes[1].talle").value("M"))
                .andExpect(jsonPath("$.alertas[0].variantes[1].color").value("Negro"))
                .andExpect(jsonPath("$.alertas[0].variantes[1].stock").value(0))
                .andExpect(jsonPath("$.hoy.cantidad").value(2))
                .andExpect(jsonPath("$.hoy.total").value(60000))
                .andExpect(jsonPath("$.mes.cantidad").value(2))
                .andExpect(jsonPath("$.mes.total").value(60000))
                .andExpect(jsonPath("$.masVendidas.length()").value(2))
                .andExpect(jsonPath("$.masVendidas[0].prendaId").value(topId))
                .andExpect(jsonPath("$.masVendidas[0].nombre").value("Top Morley"))
                .andExpect(jsonPath("$.masVendidas[0].portadaUrl").value("/api/public/fotos/foto-top-1-min.jpg"))
                .andExpect(jsonPath("$.masVendidas[0].activa").value(true))
                .andExpect(jsonPath("$.masVendidas[0].unidades").value(2))
                .andExpect(jsonPath("$.masVendidas[1].prendaId").value(bodyId))
                .andExpect(jsonPath("$.masVendidas[1].nombre").value("Body Satin"))
                .andExpect(jsonPath("$.masVendidas[1].portadaUrl").value(nullValue()))
                .andExpect(jsonPath("$.masVendidas[1].activa").value(false))
                .andExpect(jsonPath("$.masVendidas[1].unidades").value(1));
    }

    @Test
    void prendaActivaSinVariantesNoApareceEnAlertas() throws Exception {
        crearPrenda("Vestido sin variantes", 35000, true);

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertas").isEmpty());
    }

    @Test
    void hoyYMesCoincidenConResumenDeVentasConAnuladaEnElMedio() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000, true);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 10);
        LocalDate hoy = hoy();
        LocalDate inicioMes = Periodo.MES.desde(hoy);

        insertarVenta(hoy, 18000, null, varianteId, 1);
        insertarVenta(hoy, 99999, Instant.now(), varianteId, 5);
        insertarVenta(inicioMes, 25000, null, varianteId, 2);
        insertarVenta(inicioMes.minusDays(1), 40000, null, varianteId, 3);

        long cantHoy = hoy.equals(inicioMes) ? 2 : 1;
        long totalHoy = hoy.equals(inicioMes) ? 43000 : 18000;

        mockMvc.perform(get("/api/admin/ventas/resumen?periodo=hoy").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad").value(cantHoy))
                .andExpect(jsonPath("$.total").value(totalHoy));

        mockMvc.perform(get("/api/admin/ventas/resumen?periodo=mes").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad").value(2))
                .andExpect(jsonPath("$.total").value(43000));

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hoy.cantidad").value(cantHoy))
                .andExpect(jsonPath("$.hoy.total").value(totalHoy))
                .andExpect(jsonPath("$.mes.cantidad").value(2))
                .andExpect(jsonPath("$.mes.total").value(43000));
    }

    @Test
    void despuesDeAnularUnaVentaDejaDeContarEnDashboard() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000, true);
        Long varianteId = crearVariante(prendaId, "S", "Negro", 5);
        LocalDate hoy = hoy();

        String respuestaAlta = mockMvc.perform(post("/api/admin/ventas").with(jwt())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "clave": "%s",
                          "fecha": "%s",
                          "total": 36000,
                          "medioPago": "EFECTIVO",
                          "lineas": [{"varianteId": %d, "cantidad": 2}]
                        }
                        """.formatted(UUID.randomUUID(), hoy, varianteId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Long ventaId = Long.valueOf(respuestaAlta.replaceAll("^\\{\"id\":(\\d+),.*$", "$1"));

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hoy.cantidad").value(1))
                .andExpect(jsonPath("$.hoy.total").value(36000))
                .andExpect(jsonPath("$.masVendidas.length()").value(1));

        mockMvc.perform(post("/api/admin/ventas/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isOk());

        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hoy.cantidad").value(0))
                .andExpect(jsonPath("$.hoy.total").value(0))
                .andExpect(jsonPath("$.mes.cantidad").value(0))
                .andExpect(jsonPath("$.mes.total").value(0))
                .andExpect(jsonPath("$.masVendidas").isEmpty());
    }

    @Test
    void sinDatosDevuelveListasVaciasYCeros() throws Exception {
        mockMvc.perform(get(URL).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alertas").isEmpty())
                .andExpect(jsonPath("$.hoy.cantidad").value(0))
                .andExpect(jsonPath("$.hoy.total").value(0))
                .andExpect(jsonPath("$.mes.cantidad").value(0))
                .andExpect(jsonPath("$.mes.total").value(0))
                .andExpect(jsonPath("$.masVendidas").isEmpty());
    }

    @Test
    void sinTokenDa401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }
}

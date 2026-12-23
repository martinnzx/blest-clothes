package com.blest.ventas.controller;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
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
 * Listado paginado, resumen por período y detalle de ventas de punta a punta contra Postgres real
 * (CA-16 a CA-19).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ConsultarVentasIntegrationTest {

    private static final String URL = "/api/admin/ventas";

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

    private Long crearPrenda(String nombre, int precio) {
        return jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES (?, ?, ?, now(), now())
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

    private Long insertarVenta(LocalDate fecha, long total, Instant anuladaEn, Long varianteId, int cantidad) {
        Long ventaId = jdbc.queryForObject("""
                INSERT INTO venta (clave, fecha, creado_en, subtotal, total, medio_pago, anulada_en)
                VALUES (?, ?, now(), ?, ?, 'EFECTIVO', ?)
                RETURNING id
                """, Long.class, UUID.randomUUID(), fecha, total, total,
                anuladaEn != null ? java.sql.Timestamp.from(anuladaEn) : null);
        jdbc.update("""
                INSERT INTO detalle_venta (venta_id, variante_id, prenda_nombre, talle_nombre, color_nombre, precio_unitario, cantidad)
                VALUES (?, ?, 'Top Morley', 'M', 'Negro', 18000, ?)
                """, ventaId, varianteId, cantidad);
        return ventaId;
    }

    @Test
    void ordenaPorFechaDescendenteYEnElMismoDiaPorIdDescendenteConUnidadesYAnulada() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long v1 = crearVariante(prendaId, "S", "Negro", 10);
        Long v2 = crearVariante(prendaId, "M", "Blanco", 10);
        LocalDate hoy = hoy();
        LocalDate ayer = hoy.minusDays(1);

        Long primeraHoy = insertarVenta(hoy, 18000, null, v1, 1);
        Long deAyer = insertarVenta(ayer, 36000, Instant.now(), v1, 2);
        Long segundaHoy = insertarVenta(hoy, 54000, null, v1, 2);
        // Suma una segunda línea a segundaHoy para verificar la suma de unidades (2 + 3 = 5)
        jdbc.update("""
                INSERT INTO detalle_venta (venta_id, variante_id, prenda_nombre, talle_nombre, color_nombre, precio_unitario, cantidad)
                VALUES (?, ?, 'Top Morley', 'M', 'Blanco', 18000, 3)
                """, segundaHoy, v2);

        mockMvc.perform(get(URL + "?sort=total,asc").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElementos").value(3))
                .andExpect(jsonPath("$.ultima").value(true))
                .andExpect(jsonPath("$.contenido[0].id").value(segundaHoy))
                .andExpect(jsonPath("$.contenido[0].fecha").value(hoy.toString()))
                .andExpect(jsonPath("$.contenido[0].total").value(54000))
                .andExpect(jsonPath("$.contenido[0].unidades").value(5))
                .andExpect(jsonPath("$.contenido[0].anulada").value(false))
                .andExpect(jsonPath("$.contenido[1].id").value(primeraHoy))
                .andExpect(jsonPath("$.contenido[1].unidades").value(1))
                .andExpect(jsonPath("$.contenido[2].id").value(deAyer))
                .andExpect(jsonPath("$.contenido[2].anulada").value(true));
    }

    @Test
    void paginaDeAVeinteVentas() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long v1 = crearVariante(prendaId, "M", "Negro", 50);
        LocalDate hoy = hoy();
        for (int i = 0; i < 22; i++) {
            insertarVenta(hoy, 18000, null, v1, 1);
        }

        mockMvc.perform(get(URL + "?page=0").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contenido.length()").value(20))
                .andExpect(jsonPath("$.totalElementos").value(22))
                .andExpect(jsonPath("$.ultima").value(false));

        mockMvc.perform(get(URL + "?page=1").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contenido.length()").value(2))
                .andExpect(jsonPath("$.ultima").value(true));
    }

    @Test
    void filtraListaYResumenPorCadaPeriodoSinContarAnuladas() throws Exception {
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long v1 = crearVariante(prendaId, "M", "Negro", 20);
        LocalDate hoy = hoy();

        // 4 ventas en fechas límite relativas a hoy (funciona cualquier día de la semana/mes)
        record Caso(LocalDate fecha, long total, boolean anulada) {
        }
        List<Caso> ventas = List.of(
                new Caso(hoy, 10000, false),
                new Caso(hoy, 99999, true), // anulada: sale en la lista, no suma en el resumen
                new Caso(Periodo.SEMANA.desde(hoy).minusDays(1), 20000, false),
                new Caso(Periodo.MES.desde(hoy).minusDays(1), 30000, false));
        for (Caso c : ventas) {
            insertarVenta(c.fecha(), c.total(), c.anulada() ? Instant.now() : null, v1, 1);
        }

        for (Periodo periodo : Periodo.values()) {
            LocalDate desde = periodo.desde(hoy);
            long esperadasLista = ventas.stream().filter(c -> !c.fecha().isBefore(desde)).count();
            long esperadasResumen = ventas.stream()
                    .filter(c -> !c.fecha().isBefore(desde) && !c.anulada()).count();
            long totalEsperado = ventas.stream()
                    .filter(c -> !c.fecha().isBefore(desde) && !c.anulada())
                    .mapToLong(Caso::total).sum();

            mockMvc.perform(get(URL).param("periodo", periodo.valor()).with(jwt()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalElementos").value(esperadasLista));

            mockMvc.perform(get(URL + "/resumen").param("periodo", periodo.valor()).with(jwt()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.cantidad").value(esperadasResumen))
                    .andExpect(jsonPath("$.total").value(totalEsperado));
        }
    }

    @Test
    void periodoVacioDevuelveCeroEnResumenYListaVacia() throws Exception {
        mockMvc.perform(get(URL + "?periodo=hoy").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contenido").isEmpty())
                .andExpect(jsonPath("$.totalElementos").value(0));

        mockMvc.perform(get(URL + "/resumen?periodo=hoy").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad").value(0))
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void periodoInvalidoDa400() throws Exception {
        mockMvc.perform(get(URL + "?periodo=anio").with(jwt()))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get(URL + "/resumen?periodo=invalido").with(jwt()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void detalleInexistenteDa404() throws Exception {
        mockMvc.perform(get(URL + "/999999").with(jwt()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No existe la venta"));
    }

    @Test
    void cadaLineaLlevaLaMiniaturaDeSuPrendaONullSiNoTieneFotos() throws Exception { // CA-49 del rediseño visual
        Long conFoto = crearPrenda("Top Morley", 18000);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'top-espalda', 2)", conFoto);
        jdbc.update("INSERT INTO foto_prenda (prenda_id, clave, orden) VALUES (?, 'top-frente', 1)", conFoto);
        Long sinFoto = crearPrenda("Jean Mom", 30000);
        Long negroM = crearVariante(conFoto, "M", "Negro", 5);
        Long negroS = crearVariante(conFoto, "S", "Negro", 5);
        Long jean = crearVariante(sinFoto, "M", "Negro", 5);
        jdbc.update("UPDATE prenda SET activa = false WHERE id IN (?, ?)", conFoto, sinFoto); // la foto sale igual
        String miniatura = "/api/public/fotos/top-frente-min.jpg";

        // Dos líneas de la misma prenda y una de otra sin fotos
        Long ventaId = insertarVenta(hoy(), 66000, null, negroM, 1);
        jdbc.update("""
                INSERT INTO detalle_venta (venta_id, variante_id, prenda_nombre, talle_nombre, color_nombre, precio_unitario, cantidad)
                VALUES (?, ?, 'Top Morley', 'S', 'Negro', 18000, 1), (?, ?, 'Jean Mom', 'M', 'Negro', 30000, 1)
                """, ventaId, negroS, ventaId, jean);

        mockMvc.perform(get(URL + "/" + ventaId).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lineas.length()").value(3))
                .andExpect(jsonPath("$.lineas[?(@.talle == 'M' && @.prenda == 'Top Morley')].portadaUrl").value(miniatura))
                .andExpect(jsonPath("$.lineas[?(@.talle == 'S')].portadaUrl").value(miniatura))
                .andExpect(jsonPath("$.lineas[?(@.prenda == 'Jean Mom')].portadaUrl").value(contains(nullValue())));

        // Anular devuelve el mismo detalle, también con las fotos
        mockMvc.perform(post(URL + "/" + ventaId + "/anulacion").with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lineas[?(@.talle == 'S')].portadaUrl").value(miniatura));
    }

    @Test
    void detalleConservaNombreYPrecioDespuesDeEditarLaPrenda() throws Exception { // CA-19
        Long prendaId = crearPrenda("Top Morley", 18000);
        Long varianteId = crearVariante(prendaId, "M", "Negro", 5);
        LocalDate hoy = hoy();

        String respuestaAlta = mockMvc.perform(post(URL).with(jwt())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "clave": "%s",
                          "fecha": "%s",
                          "total": 18000,
                          "medioPago": "TRANSFERENCIA",
                          "lineas": [{"varianteId": %d, "cantidad": 1}]
                        }
                        """.formatted(UUID.randomUUID(), hoy, varianteId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Long ventaId = Long.valueOf(respuestaAlta.replaceAll("^\\{\"id\":(\\d+),.*$", "$1"));

        // Editamos la prenda: cambia nombre y precio
        mockMvc.perform(put("/api/admin/prendas/" + prendaId).with(jwt())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nombre": "Body Morley Nuevo", "precio": 25000, "categoriaId": %d}
                        """.formatted(idDe("categoria", "Bodys"))))
                .andExpect(status().isOk());

        // El detalle de la venta conserva los datos del momento en que se cargó
        mockMvc.perform(get(URL + "/" + ventaId).with(jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ventaId))
                .andExpect(jsonPath("$.subtotal").value(18000))
                .andExpect(jsonPath("$.total").value(18000))
                .andExpect(jsonPath("$.medioPago").value("TRANSFERENCIA"))
                .andExpect(jsonPath("$.lineas[0].prendaId").value(prendaId))
                .andExpect(jsonPath("$.lineas[0].prenda").value("Top Morley"))
                .andExpect(jsonPath("$.lineas[0].talle").value("M"))
                .andExpect(jsonPath("$.lineas[0].color").value("Negro"))
                .andExpect(jsonPath("$.lineas[0].precioUnitario").value(18000))
                .andExpect(jsonPath("$.lineas[0].cantidad").value(1));
    }

    @Test
    void sinTokenDa401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/resumen")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL + "/1")).andExpect(status().isUnauthorized());
    }
}

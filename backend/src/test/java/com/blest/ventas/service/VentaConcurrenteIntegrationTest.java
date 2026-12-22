package com.blest.ventas.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import com.blest.TestcontainersConfiguration;
import com.blest.shared.ConflictoException;
import com.blest.shared.ZonaNegocio;
import com.blest.ventas.domain.MedioPago;
import com.blest.ventas.dto.LineaVentaRequest;
import com.blest.ventas.dto.VentaRequest;
import com.blest.ventas.service.VentaService.ResultadoRegistro;

/**
 * Concurrencia real con dos hilos contra Postgres: verifica que el bloqueo pesimista de prendas
 * evita dejar stock negativo (CA-14) y que dos pedidos simultáneos con la misma clave registran
 * una sola venta y descuentan una sola vez (CA-8).
 *
 * No es @Transactional: los datos iniciales se confirman antes para que los dos hilos los vean,
 * y @AfterEach limpia en orden (detalle_venta, venta y prenda).
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class VentaConcurrenteIntegrationTest {

    @Autowired
    private VentaService ventaService;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private Clock clock;

    private final List<UUID> clavesCreadas = new ArrayList<>();
    private final List<Long> prendasCreadas = new ArrayList<>();

    @AfterEach
    void limpiar() {
        for (UUID clave : clavesCreadas) {
            jdbc.update("""
                    DELETE FROM detalle_venta
                    WHERE venta_id IN (SELECT id FROM venta WHERE clave = ?)
                    """, clave);
            jdbc.update("DELETE FROM venta WHERE clave = ?", clave);
        }
        for (Long prendaId : prendasCreadas) {
            jdbc.update("DELETE FROM prenda WHERE id = ?", prendaId);
        }
        clavesCreadas.clear();
        prendasCreadas.clear();
    }

    private Long crearVarianteConStock(int stock) {
        Long prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top concurrente', 18000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
        prendasCreadas.add(prendaId);
        return jdbc.queryForObject("""
                INSERT INTO variante (prenda_id, talle_id, color_id, stock)
                VALUES (?, (SELECT id FROM talle WHERE nombre = 'M'), (SELECT id FROM color WHERE nombre = 'Negro'), ?)
                RETURNING id
                """, Long.class, prendaId, stock);
    }

    private VentaRequest request(UUID clave, Long varianteId, int cantidad) {
        LocalDate hoy = ZonaNegocio.hoy(clock);
        return new VentaRequest(
                clave,
                hoy,
                BigDecimal.valueOf(18000L * cantidad),
                MedioPago.EFECTIVO,
                List.of(new LineaVentaRequest(varianteId, BigDecimal.valueOf(cantidad))));
    }

    @Test
    void dosHilosVendenLaUltimaUnidadUnaSeRegistraYOtraFallaPorStock() throws Exception {
        Long varianteId = crearVarianteConStock(1);
        UUID clave1 = UUID.randomUUID();
        UUID clave2 = UUID.randomUUID();
        clavesCreadas.add(clave1);
        clavesCreadas.add(clave2);

        CountDownLatch listos = new CountDownLatch(2);
        CountDownLatch largada = new CountDownLatch(1);

        List<Object> resultados = new ArrayList<>();
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Object> f1 = pool.submit(() -> ejecutarConBarrera(listos, largada, request(clave1, varianteId, 1)));
            Future<Object> f2 = pool.submit(() -> ejecutarConBarrera(listos, largada, request(clave2, varianteId, 1)));

            listos.await();
            largada.countDown();

            resultados.add(f1.get());
            resultados.add(f2.get());
        }

        long exitosas = resultados.stream().filter(ResultadoRegistro.class::isInstance).count();
        long conflictos = resultados.stream().filter(ConflictoException.class::isInstance).count();
        assertThat(exitosas).isEqualTo(1);
        assertThat(conflictos).isEqualTo(1);

        int stockFinal = jdbc.queryForObject("SELECT stock FROM variante WHERE id = ?", Integer.class, varianteId);
        int ventasRegistradas = jdbc.queryForObject(
                "SELECT count(*) FROM venta WHERE clave IN (?, ?)", Integer.class, clave1, clave2);
        assertThat(stockFinal).isZero();
        assertThat(ventasRegistradas).isEqualTo(1);
    }

    @Test
    void dosHilosConLaMismaClaveRegistranUnaSolaVentaYUnSoloDescuento() throws Exception {
        Long varianteId = crearVarianteConStock(5);
        UUID clave = UUID.randomUUID();
        clavesCreadas.add(clave);

        CountDownLatch listos = new CountDownLatch(2);
        CountDownLatch largada = new CountDownLatch(1);

        ResultadoRegistro r1;
        ResultadoRegistro r2;
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<ResultadoRegistro> f1 = pool.submit(() -> {
                listos.countDown();
                largada.await();
                return ventaService.registrar(request(clave, varianteId, 2));
            });
            Future<ResultadoRegistro> f2 = pool.submit(() -> {
                listos.countDown();
                largada.await();
                return ventaService.registrar(request(clave, varianteId, 2));
            });

            listos.await();
            largada.countDown();

            r1 = f1.get();
            r2 = f2.get();
        }

        assertThat(r1.venta().id()).isEqualTo(r2.venta().id());
        assertThat(List.of(r1.creada(), r2.creada())).containsExactlyInAnyOrder(true, false);

        int stockFinal = jdbc.queryForObject("SELECT stock FROM variante WHERE id = ?", Integer.class, varianteId);
        int ventasRegistradas = jdbc.queryForObject(
                "SELECT count(*) FROM venta WHERE clave = ?", Integer.class, clave);
        assertThat(stockFinal).isEqualTo(3);
        assertThat(ventasRegistradas).isEqualTo(1);
    }

    private Object ejecutarConBarrera(CountDownLatch listos, CountDownLatch largada, VentaRequest req)
            throws InterruptedException {
        listos.countDown();
        largada.await();
        try {
            return ventaService.registrar(req);
        } catch (ConflictoException ex) {
            return ex;
        }
    }
}

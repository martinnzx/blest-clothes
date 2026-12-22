package com.blest.ventas.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Limit;
import org.springframework.jdbc.core.JdbcTemplate;

import com.blest.TestcontainersConfiguration;
import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.VarianteRepository;
import com.blest.ventas.domain.DetalleVenta;
import com.blest.ventas.domain.MedioPago;
import com.blest.ventas.domain.Venta;

/**
 * Las entidades y repositorios de ventas contra Postgres real: migración V4, cabecera-detalle,
 * restricciones de integridad y consultas de VarianteRepository.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class VentaRepositoryIntegrationTest {

    private static final LocalDate FECHA = LocalDate.of(2026, 12, 21);
    private static final Instant AHORA = Instant.parse("2026-12-21T18:00:00Z");

    @Autowired
    private VentaRepository ventaRepository;

    @Autowired
    private PrendaRepository prendaRepository;

    @Autowired
    private VarianteRepository varianteRepository;

    @Autowired
    private TestEntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    private <T> T buscar(Class<T> tipo, String nombre) {
        return em.getEntityManager()
                .createQuery("SELECT x FROM " + tipo.getSimpleName() + " x WHERE x.nombre = :nombre", tipo)
                .setParameter("nombre", nombre)
                .getSingleResult();
    }

    private Prenda guardarPrendaConDosVariantes(String nombre, int precio) {
        Talle s = buscar(Talle.class, "S");
        Talle m = buscar(Talle.class, "M");
        Color negro = buscar(Color.class, "Negro");
        Color blanco = buscar(Color.class, "Blanco");

        Prenda prenda = new Prenda(nombre, null, precio, buscar(Categoria.class, "Tops"), AHORA);
        prenda.agregarVariante(new Variante(s, negro, 5));
        prenda.agregarVariante(new Variante(m, blanco, 3));
        Prenda guardada = prendaRepository.saveAndFlush(prenda);
        return guardada;
    }

    @Test
    void guardaUnaVentaConDosDetallesYLaVuelveALeerEnUnaConsulta() {
        Prenda top = guardarPrendaConDosVariantes("Top morley", 18000);
        List<Variante> variantes = List.copyOf(top.getVariantes());
        UUID clave = UUID.randomUUID();

        Venta venta = new Venta(clave, FECHA, AHORA, 54000, 50000, MedioPago.TRANSFERENCIA);
        venta.agregarDetalle(new DetalleVenta(variantes.get(0), 2));
        venta.agregarDetalle(new DetalleVenta(variantes.get(1), 1));

        Long ventaId = ventaRepository.saveAndFlush(venta).getId();
        em.clear();

        Statistics estadisticas = em.getEntityManager().getEntityManagerFactory()
                .unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
        estadisticas.clear();

        try {
            Venta leida = ventaRepository.findDetalleById(ventaId).orElseThrow();
            em.clear();

            assertThat(leida.getClave()).isEqualTo(clave);
            assertThat(leida.getFecha()).isEqualTo(FECHA);
            assertThat(leida.getCreadoEn()).isEqualTo(AHORA);
            assertThat(leida.getSubtotal()).isEqualTo(54000);
            assertThat(leida.getTotal()).isEqualTo(50000);
            assertThat(leida.getMedioPago()).isEqualTo(MedioPago.TRANSFERENCIA);
            assertThat(leida.isAnulada()).isFalse();
            assertThat(leida.getAnuladaEn()).isNull();
            assertThat(leida.getDetalles()).hasSize(2)
                    .extracting(d -> d.getPrendaNombre() + " " + d.getTalleNombre() + " "
                            + d.getColorNombre() + " $" + d.getPrecioUnitario() + " x" + d.getCantidad())
                    .containsExactly(
                            "Top morley S Negro $18000 x2",
                            "Top morley M Blanco $18000 x1");
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);

            estadisticas.clear();
            Venta porClave = ventaRepository.findByClave(clave).orElseThrow();
            em.clear();
            assertThat(porClave.getId()).isEqualTo(ventaId);
            assertThat(porClave.getDetalles()).hasSize(2);
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);
        } finally {
            estadisticas.setStatisticsEnabled(false);
        }
    }

    @Test
    void anularGuardaLaFechaDeAnulacion() {
        Prenda top = guardarPrendaConDosVariantes("Top morley", 18000);
        Variante variante = top.getVariantes().iterator().next();

        Venta venta = new Venta(UUID.randomUUID(), FECHA, AHORA, 18000, 18000, null);
        venta.agregarDetalle(new DetalleVenta(variante, 1));
        Long ventaId = ventaRepository.saveAndFlush(venta).getId();
        em.clear();

        Instant momentoAnulacion = AHORA.plusSeconds(600);
        Venta cargada = ventaRepository.findDetalleById(ventaId).orElseThrow();
        cargada.anular(momentoAnulacion);
        em.flush();
        em.clear();

        Venta anulada = ventaRepository.findDetalleById(ventaId).orElseThrow();
        assertThat(anulada.isAnulada()).isTrue();
        assertThat(anulada.getAnuladaEn()).isEqualTo(momentoAnulacion);
        assertThat(anulada.getMedioPago()).isNull();
    }

    @Test
    void laBaseRechazaUnaClaveRepetida() {
        Prenda top = guardarPrendaConDosVariantes("Top morley", 18000);
        Variante variante = top.getVariantes().iterator().next();
        UUID clave = UUID.randomUUID();

        Venta primera = new Venta(clave, FECHA, AHORA, 18000, 18000, MedioPago.EFECTIVO);
        primera.agregarDetalle(new DetalleVenta(variante, 1));
        ventaRepository.saveAndFlush(primera);

        Venta duplicada = new Venta(clave, FECHA, AHORA, 18000, 18000, MedioPago.EFECTIVO);
        duplicada.agregarDetalle(new DetalleVenta(variante, 1));

        assertThatThrownBy(() -> ventaRepository.saveAndFlush(duplicada))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void laBaseRechazaUnaCantidadCero() {
        Prenda top = guardarPrendaConDosVariantes("Top morley", 18000);
        Variante variante = top.getVariantes().iterator().next();

        Venta venta = new Venta(UUID.randomUUID(), FECHA, AHORA, 18000, 18000, null);
        venta.agregarDetalle(new DetalleVenta(variante, 0));

        assertThatThrownBy(() -> ventaRepository.saveAndFlush(venta))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void laBaseRechazaBorrarUnaVarianteVendida() {
        Prenda top = guardarPrendaConDosVariantes("Top morley", 18000);
        Variante vendida = top.getVariantes().iterator().next();

        Venta venta = new Venta(UUID.randomUUID(), FECHA, AHORA, 18000, 18000, MedioPago.EFECTIVO);
        venta.agregarDetalle(new DetalleVenta(vendida, 1));
        ventaRepository.saveAndFlush(venta);
        Long varianteId = vendida.getId();
        em.clear();

        assertThatThrownBy(() -> jdbc.update("DELETE FROM variante WHERE id = ?", varianteId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void buscarPrendaIdsNoRepiteYOrdenaAscendente() {
        Prenda primera = guardarPrendaConDosVariantes("Top morley", 18000);
        Prenda segunda = guardarPrendaConDosVariantes("Vestido satin", 35000);
        List<Variante> dePrimera = List.copyOf(primera.getVariantes());
        Variante deSegunda = segunda.getVariantes().iterator().next();
        em.clear();

        List<Long> ids = varianteRepository.buscarPrendaIds(List.of(
                deSegunda.getId(),
                dePrimera.get(1).getId(),
                dePrimera.get(0).getId()));

        assertThat(ids).containsExactly(primera.getId(), segunda.getId());
    }

    @Test
    void findAllByIdInTraePrendaTalleYColorEnUnaSolaConsulta() {
        Prenda prenda = guardarPrendaConDosVariantes("Top morley", 18000);
        List<Long> varianteIds = prenda.getVariantes().stream().map(Variante::getId).toList();
        em.clear();

        Statistics estadisticas = em.getEntityManager().getEntityManagerFactory()
                .unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
        estadisticas.clear();

        try {
            List<Variante> variantes = varianteRepository.findAllByIdIn(varianteIds);
            em.clear();

            assertThat(variantes).hasSize(2)
                    .extracting(v -> v.getPrenda().getNombre() + " " + v.getTalle().getNombre() + " " + v.getColor().getNombre())
                    .containsExactlyInAnyOrder("Top morley S Negro", "Top morley M Blanco");
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);
        } finally {
            estadisticas.setStatisticsEnabled(false);
        }
    }

    @Test
    void buscarConStockHastaFiltraActivasRespetaOrdenYTraeTodoEnUnaConsulta() {
        Categoria tops = buscar(Categoria.class, "Tops");
        Talle s = buscar(Talle.class, "S");
        Talle m = buscar(Talle.class, "M");
        Talle l = buscar(Talle.class, "L");
        Color negro = buscar(Color.class, "Negro");
        Color blanco = buscar(Color.class, "Blanco");

        Prenda top = new Prenda("Top morley", null, 18000, tops, AHORA);
        top.cambiarActiva(true, AHORA);
        top.agregarVariante(new Variante(l, negro, 2));
        top.agregarVariante(new Variante(s, negro, 0));
        top.agregarVariante(new Variante(m, negro, 1));
        top.agregarVariante(new Variante(m, blanco, 3));
        prendaRepository.saveAndFlush(top);

        Prenda body = new Prenda("body encaje", null, 22000, tops, AHORA);
        body.cambiarActiva(true, AHORA);
        body.agregarVariante(new Variante(m, blanco, 2));
        body.agregarVariante(new Variante(s, negro, 1));
        prendaRepository.saveAndFlush(body);

        Prenda inactiva = new Prenda("Aro inactivo", null, 10000, tops, AHORA);
        inactiva.agregarVariante(new Variante(s, negro, 0));
        prendaRepository.saveAndFlush(inactiva);

        em.clear();

        Statistics estadisticas = em.getEntityManager().getEntityManagerFactory()
                .unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
        estadisticas.clear();

        try {
            List<Variante> resultado = varianteRepository.buscarConStockHasta(2);
            em.clear();

            assertThat(resultado)
                    .extracting(v -> v.getPrenda().getNombre() + " " + v.getTalle().getNombre()
                            + " " + v.getColor().getNombre() + " (" + v.getStock() + ")")
                    .containsExactly(
                            "body encaje S Negro (1)",
                            "body encaje M Blanco (2)",
                            "Top morley S Negro (0)",
                            "Top morley M Negro (1)",
                            "Top morley L Negro (2)");
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);
        } finally {
            estadisticas.setStatisticsEnabled(false);
        }
    }

    @Test
    void buscarMasVendidasAgrupaPorPrendaOrdenaRespetaLimiteYFiltraPorFechaYAnuladas() {
        Categoria tops = buscar(Categoria.class, "Tops");
        Talle s = buscar(Talle.class, "S");
        Talle m = buscar(Talle.class, "M");
        Color negro = buscar(Color.class, "Negro");
        Color blanco = buscar(Color.class, "Blanco");

        // Prenda activa que se vende en dos variantes y dos ventas distintas, y luego se renombra
        Prenda top = new Prenda("Top viejo", null, 18000, tops, AHORA);
        top.cambiarActiva(true, AHORA);
        Variante topS = new Variante(s, negro, 10);
        Variante topM = new Variante(m, blanco, 10);
        top.agregarVariante(topS);
        top.agregarVariante(topM);
        prendaRepository.saveAndFlush(top);

        // Prenda inactiva con 3 unidades (empata con Remera, viene antes por nombre)
        Prenda body = new Prenda("Body satin", null, 20000, tops, AHORA);
        Variante bodyS = new Variante(s, negro, 10);
        body.agregarVariante(bodyS);
        prendaRepository.saveAndFlush(body);

        // Prenda activa con 3 unidades (desempate por nombre con Body satin)
        Prenda remera = new Prenda("remera basica", null, 15000, tops, AHORA);
        remera.cambiarActiva(true, AHORA);
        Variante remeraS = new Variante(s, blanco, 10);
        remera.agregarVariante(remeraS);
        prendaRepository.saveAndFlush(remera);

        // Cuarta prenda con 1 unidad (queda afuera con Limit.of(3))
        Prenda shortPrenda = new Prenda("Short denim", null, 25000, tops, AHORA);
        shortPrenda.cambiarActiva(true, AHORA);
        Variante shortS = new Variante(s, negro, 10);
        shortPrenda.agregarVariante(shortS);
        prendaRepository.saveAndFlush(shortPrenda);

        LocalDate desde = LocalDate.of(2026, 12, 1);

        // Venta el mismo día "desde" con el nombre viejo del top (2 unidades) + body (3 unidades)
        Venta v1 = new Venta(UUID.randomUUID(), desde, AHORA, 96000, 96000, MedioPago.EFECTIVO);
        v1.agregarDetalle(new DetalleVenta(topS, 2));
        v1.agregarDetalle(new DetalleVenta(bodyS, 3));
        ventaRepository.saveAndFlush(v1);

        // Renombrar top después de la primera venta
        top.editar("Top nuevo", null, 18000, tops, AHORA.plusSeconds(60));
        prendaRepository.saveAndFlush(top);

        // Segunda venta dentro del período: otra variante del top (3 unidades -> total 5) + remera (3) + short (1)
        Venta v2 = new Venta(UUID.randomUUID(), LocalDate.of(2026, 12, 15), AHORA, 124000, 124000, MedioPago.TRANSFERENCIA);
        v2.agregarDetalle(new DetalleVenta(topM, 3));
        v2.agregarDetalle(new DetalleVenta(remeraS, 3));
        v2.agregarDetalle(new DetalleVenta(shortS, 1));
        ventaRepository.saveAndFlush(v2);

        // Venta anulada dentro del período: no debe sumar (le daría 10 a shortPrenda)
        Venta anulada = new Venta(UUID.randomUUID(), LocalDate.of(2026, 12, 16), AHORA, 250000, 250000, MedioPago.EFECTIVO);
        anulada.agregarDetalle(new DetalleVenta(shortS, 10));
        anulada.anular(AHORA.plusSeconds(120));
        ventaRepository.saveAndFlush(anulada);

        // Venta anterior a "desde": no debe sumar (le daría 10 a shortPrenda)
        Venta anterior = new Venta(UUID.randomUUID(), LocalDate.of(2026, 11, 30), AHORA, 250000, 250000, MedioPago.EFECTIVO);
        anterior.agregarDetalle(new DetalleVenta(shortS, 10));
        ventaRepository.saveAndFlush(anterior);

        em.clear();

        List<VentaRepository.PrendaMasVendida> resultado = ventaRepository.buscarMasVendidas(desde, Limit.of(3));

        assertThat(resultado).hasSize(3);
        assertThat(resultado)
                .extracting(
                        VentaRepository.PrendaMasVendida::getPrendaId,
                        VentaRepository.PrendaMasVendida::getNombre,
                        VentaRepository.PrendaMasVendida::isActiva,
                        VentaRepository.PrendaMasVendida::getUnidades)
                .containsExactly(
                        tuple(top.getId(), "Top nuevo", true, 5L),
                        tuple(body.getId(), "Body satin", false, 3L),
                        tuple(remera.getId(), "remera basica", true, 3L));
    }
}

package com.blest.ventas.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.VarianteRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DatosInvalidosException;
import com.blest.shared.RecursoNoEncontradoException;
import com.blest.ventas.domain.DetalleVenta;
import com.blest.ventas.domain.MedioPago;
import com.blest.ventas.domain.Venta;
import com.blest.ventas.dto.LineaVentaRequest;
import com.blest.ventas.dto.VentaRequest;
import com.blest.ventas.service.VentaService.ResultadoRegistro;
import com.blest.ventas.repository.VentaRepository;

/**
 * Tests unitarios de VentaService con Mockito y reloj fijo a las 22:00 del 21/12 en Argentina
 * (que en UTC ya es 22/12 01:00).
 */
class VentaServiceTest {

    // 22:00 del 21/12/2026 en Argentina (UTC-3), pero ya 22/12 en UTC
    private static final Instant AHORA = Instant.parse("2026-12-22T01:00:00Z");
    private static final Instant ANTES = Instant.parse("2026-12-20T12:00:00Z");
    private static final LocalDate HOY_ARG = LocalDate.of(2026, 12, 21);
    private static final LocalDate MANANA_ARG = LocalDate.of(2026, 12, 22);

    private VentaRepository ventaRepository;
    private VarianteRepository varianteRepository;
    private PrendaRepository prendaRepository;
    private VentaService service;

    private final Categoria tops = new Categoria("Tops");
    private final Talle talleS = new Talle("S", 1);
    private final Talle talleM = new Talle("M", 2);
    private final Color negro = new Color("Negro", "#000000");
    private final Color blanco = new Color("Blanco", "#FFFFFF");

    @BeforeEach
    void setUp() {
        ventaRepository = mock(VentaRepository.class);
        varianteRepository = mock(VarianteRepository.class);
        prendaRepository = mock(PrendaRepository.class);
        service = new VentaService(ventaRepository, varianteRepository, prendaRepository,
                Clock.fixed(AHORA, ZoneOffset.UTC));
        when(ventaRepository.save(any(Venta.class))).thenAnswer(inv -> {
            Venta v = inv.getArgument(0);
            ReflectionTestUtils.setField(v, "id", 100L);
            return v;
        });
    }

    private Prenda crearPrenda(Long id, String nombre, int precio, boolean activa) {
        Prenda prenda = new Prenda(nombre, null, precio, tops, ANTES);
        ReflectionTestUtils.setField(prenda, "id", id);
        if (activa) {
            prenda.cambiarActiva(true, ANTES);
        }
        return prenda;
    }

    private Variante agregarVariante(Prenda prenda, Long varianteId, Talle talle, Color color, int stock) {
        Variante variante = new Variante(talle, color, stock);
        ReflectionTestUtils.setField(variante, "id", varianteId);
        prenda.agregarVariante(variante);
        return variante;
    }

    private LineaVentaRequest linea(Long varianteId, int cantidad) {
        return new LineaVentaRequest(varianteId, BigDecimal.valueOf(cantidad));
    }

    @Test
    void registraUnaVentaCalculaSubtotalCopiaDatosYDescuentaStock() {
        Prenda top = spy(crearPrenda(10L, "Top Morley", 18000, true));
        Variante v1 = agregarVariante(top, 1L, talleS, negro, 5);
        Variante v2 = agregarVariante(top, 2L, talleM, blanco, 3);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(1L, 2L))).thenReturn(List.of(10L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(1L, 2L))).thenReturn(List.of(v1, v2));

        VentaRequest request = new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(50000), MedioPago.TRANSFERENCIA,
                List.of(linea(1L, 2), linea(2L, 1)));

        ResultadoRegistro resultado = service.registrar(request);

        assertThat(resultado.creada()).isTrue();
        assertThat(resultado.venta().id()).isEqualTo(100L);
        assertThat(resultado.venta().fecha()).isEqualTo(HOY_ARG);
        assertThat(resultado.venta().creadoEn()).isEqualTo(AHORA);
        assertThat(resultado.venta().subtotal()).isEqualTo(54000L);
        assertThat(resultado.venta().total()).isEqualTo(50000L);
        assertThat(resultado.venta().medioPago()).isEqualTo(MedioPago.TRANSFERENCIA);
        assertThat(resultado.venta().anuladaEn()).isNull();
        assertThat(resultado.venta().lineas()).hasSize(2);
        assertThat(resultado.venta().lineas().get(0).prendaId()).isEqualTo(10L);
        assertThat(resultado.venta().lineas().get(0).prenda()).isEqualTo("Top Morley");
        assertThat(resultado.venta().lineas().get(0).talle()).isEqualTo("S");
        assertThat(resultado.venta().lineas().get(0).color()).isEqualTo("Negro");
        assertThat(resultado.venta().lineas().get(0).precioUnitario()).isEqualTo(18000);
        assertThat(resultado.venta().lineas().get(0).cantidad()).isEqualTo(2);

        assertThat(v1.getStock()).isEqualTo(3);
        assertThat(v2.getStock()).isEqualTo(2);
        // Dos variantes de la misma prenda: registrarCambio se llama una sola vez
        verify(top, times(1)).registrarCambio(AHORA);
        assertThat(top.getActualizadoEn()).isEqualTo(AHORA);
    }

    @Test
    void calculaSubtotalEnLongSinDesbordarInt() {
        Prenda prendaCara = crearPrenda(10L, "Vestido gala", 1_000_000_000, true);
        Variante v1 = agregarVariante(prendaCara, 1L, talleS, negro, 5);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(1L))).thenReturn(List.of(10L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(1L))).thenReturn(List.of(v1));

        VentaRequest request = new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(3_000_000_000L), null,
                List.of(linea(1L, 3)));

        ResultadoRegistro resultado = service.registrar(request);

        assertThat(resultado.venta().subtotal()).isEqualTo(3_000_000_000L);
        assertThat(resultado.venta().total()).isEqualTo(3_000_000_000L);
        assertThat(resultado.venta().medioPago()).isNull();
    }

    @Test
    void sePuedeVenderUnaPrendaInactiva() {
        Prenda inactiva = crearPrenda(10L, "Top guardado", 15000, false);
        Variante v1 = agregarVariante(inactiva, 1L, talleM, negro, 2);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(1L))).thenReturn(List.of(10L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(1L))).thenReturn(List.of(v1));

        ResultadoRegistro resultado = service.registrar(
                new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(15000), MedioPago.EFECTIVO, List.of(linea(1L, 1))));

        assertThat(resultado.creada()).isTrue();
        assertThat(v1.getStock()).isEqualTo(1);
    }

    @Test
    void usaLaZonaDeArgentinaParaAceptarHoyYRechazarManana() {
        // Reloj en 2026-12-22T01:00:00Z = 21/12 22:00 en Argentina → 22/12 es futura
        VentaRequest futura = new VentaRequest(UUID.randomUUID(), MANANA_ARG, BigDecimal.valueOf(18000), null,
                List.of(linea(1L, 1)));

        assertThatThrownBy(() -> service.registrar(futura))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage(VentaService.FECHA_FUTURA);
        verifyNoInteractions(varianteRepository, prendaRepository, ventaRepository);
    }

    @Test
    void rechazaUnAnioMalEscrito() { // 20/12/26 en un navegador de escritorio llega como 0026-12-20
        VentaRequest vieja = new VentaRequest(UUID.randomUUID(), LocalDate.of(26, 12, 20), BigDecimal.valueOf(18000),
                null, List.of(linea(1L, 1)));

        assertThatThrownBy(() -> service.registrar(vieja))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage(VentaService.FECHA_MUY_VIEJA);
        verifyNoInteractions(varianteRepository, prendaRepository, ventaRepository);
    }

    @Test
    void rechazaVarianteRepetidaSinTocarRepositorios() {
        VentaRequest request = new VentaRequest(UUID.randomUUID(), HOY_ARG, BigDecimal.valueOf(36000), null,
                List.of(linea(1L, 1), linea(1L, 2)));

        assertThatThrownBy(() -> service.registrar(request))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage(VentaService.VARIANTE_REPETIDA);
        verifyNoInteractions(varianteRepository, prendaRepository, ventaRepository);
    }

    @Test
    void bloqueaPrendasEnOrdenAscendenteAntesDeBuscarClaveYCargarVariantes() {
        Prenda prenda10 = crearPrenda(10L, "Top", 10000, true);
        Prenda prenda20 = crearPrenda(20L, "Vestido", 20000, true);
        Variante v1 = agregarVariante(prenda20, 2L, talleM, negro, 3);
        Variante v2 = agregarVariante(prenda10, 1L, talleS, blanco, 3);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(2L, 1L))).thenReturn(List.of(10L, 20L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(2L, 1L))).thenReturn(List.of(v1, v2));

        service.registrar(new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(30000), null,
                List.of(linea(2L, 1), linea(1L, 1))));

        InOrder orden = inOrder(varianteRepository, prendaRepository, ventaRepository);
        orden.verify(varianteRepository).buscarPrendaIds(List.of(2L, 1L));
        orden.verify(prendaRepository).bloquear(10L);
        orden.verify(prendaRepository).bloquear(20L);
        orden.verify(ventaRepository).findByClave(clave);
        orden.verify(varianteRepository).findAllByIdIn(List.of(2L, 1L));
        orden.verify(ventaRepository).save(any(Venta.class));
    }

    @Test
    void siLaClaveYaExisteDevuelveEsaVentaSinTocarStockNiGuardar() {
        Prenda top = crearPrenda(10L, "Top Morley", 18000, true);
        Variante v1 = agregarVariante(top, 1L, talleM, negro, 4);
        UUID clave = UUID.randomUUID();

        Venta existente = new Venta(clave, HOY_ARG, ANTES, 18000, 18000, MedioPago.EFECTIVO);
        ReflectionTestUtils.setField(existente, "id", 55L);
        existente.agregarDetalle(new DetalleVenta(v1, 1));

        when(varianteRepository.buscarPrendaIds(List.of(1L))).thenReturn(List.of(10L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.of(existente));

        ResultadoRegistro resultado = service.registrar(
                new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(18000), MedioPago.EFECTIVO, List.of(linea(1L, 1))));

        assertThat(resultado.creada()).isFalse();
        assertThat(resultado.venta().id()).isEqualTo(55L);
        assertThat(v1.getStock()).isEqualTo(4);
        verify(varianteRepository, never()).findAllByIdIn(any());
        verify(ventaRepository, never()).save(any());
    }

    @Test
    void siFaltaAlgunaVarianteDa409YNoGuarda() {
        Prenda top = crearPrenda(10L, "Top Morley", 18000, true);
        Variante v1 = agregarVariante(top, 1L, talleM, negro, 4);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(1L, 99L))).thenReturn(List.of(10L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(1L, 99L))).thenReturn(List.of(v1));

        assertThatThrownBy(() -> service.registrar(
                new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(36000), null, List.of(linea(1L, 1), linea(99L, 1)))))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(VentaService.VARIANTE_INEXISTENTE);

        assertThat(v1.getStock()).isEqualTo(4);
        verify(ventaRepository, never()).save(any());
    }

    @Test
    void siFaltaStockEnVariasLineasNombraTodasYNoDescuentaNada() {
        Prenda top = crearPrenda(10L, "Top Morley", 18000, true);
        Prenda vestido = crearPrenda(20L, "Vestido Satin", 35000, true);
        Variante vOk = agregarVariante(top, 1L, talleS, blanco, 5);
        Variante vFalta1 = agregarVariante(top, 2L, talleM, negro, 1);
        Variante vFalta2 = agregarVariante(vestido, 3L, talleS, negro, 0);
        UUID clave = UUID.randomUUID();

        when(varianteRepository.buscarPrendaIds(List.of(1L, 2L, 3L))).thenReturn(List.of(10L, 20L));
        when(ventaRepository.findByClave(clave)).thenReturn(Optional.empty());
        when(varianteRepository.findAllByIdIn(List.of(1L, 2L, 3L))).thenReturn(List.of(vOk, vFalta1, vFalta2));

        VentaRequest request = new VentaRequest(clave, HOY_ARG, BigDecimal.valueOf(89000), null,
                List.of(linea(1L, 2), linea(2L, 2), linea(3L, 1)));

        assertThatThrownBy(() -> service.registrar(request))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("No alcanza el stock de Top Morley (M · Negro): quedan 1. "
                        + "No alcanza el stock de Vestido Satin (S · Negro): quedan 0.");

        assertThat(vOk.getStock()).isEqualTo(5);
        assertThat(vFalta1.getStock()).isEqualTo(1);
        assertThat(vFalta2.getStock()).isZero();
        verify(ventaRepository, never()).save(any());
    }

    // ---- Anular (CA-21, CA-22) ----

    @Test
    void anularBloqueaVentaYPrendasEnOrdenReponeStockYMarcaAnuladaEn() {
        Prenda prenda10 = spy(crearPrenda(10L, "Top Morley", 18000, true));
        Prenda prenda20 = spy(crearPrenda(20L, "Vestido Satin", 35000, true));
        Variante v1 = agregarVariante(prenda10, 1L, talleS, negro, 1);
        Variante v2 = agregarVariante(prenda10, 2L, talleM, blanco, 0);
        Variante v3 = agregarVariante(prenda20, 3L, talleS, negro, 2);

        Venta venta = new Venta(UUID.randomUUID(), HOY_ARG, ANTES, 89000, 89000, MedioPago.EFECTIVO);
        ReflectionTestUtils.setField(venta, "id", 50L);
        venta.agregarDetalle(new DetalleVenta(v1, 2));
        venta.agregarDetalle(new DetalleVenta(v2, 1));
        venta.agregarDetalle(new DetalleVenta(v3, 3));

        when(ventaRepository.findDetalleById(50L)).thenReturn(Optional.of(venta));
        when(varianteRepository.buscarPrendaIds(List.of(1L, 2L, 3L))).thenReturn(List.of(10L, 20L));
        when(varianteRepository.findAllByIdIn(List.of(1L, 2L, 3L))).thenReturn(List.of(v1, v2, v3));

        var respuesta = service.anular(50L);

        assertThat(respuesta.anuladaEn()).isEqualTo(AHORA);
        assertThat(venta.isAnulada()).isTrue();
        assertThat(v1.getStock()).isEqualTo(3);
        assertThat(v2.getStock()).isEqualTo(1);
        assertThat(v3.getStock()).isEqualTo(5);
        verify(prenda10, times(1)).registrarCambio(AHORA);
        verify(prenda20, times(1)).registrarCambio(AHORA);

        InOrder orden = inOrder(ventaRepository, varianteRepository, prendaRepository);
        orden.verify(ventaRepository).bloquear(50L);
        orden.verify(ventaRepository).findDetalleById(50L);
        orden.verify(varianteRepository).buscarPrendaIds(List.of(1L, 2L, 3L));
        orden.verify(prendaRepository).bloquear(10L);
        orden.verify(prendaRepository).bloquear(20L);
        orden.verify(varianteRepository).findAllByIdIn(List.of(1L, 2L, 3L));
    }

    @Test
    void anularDosVecesDa409YNoReponeStock() {
        Prenda top = crearPrenda(10L, "Top Morley", 18000, true);
        Variante v1 = agregarVariante(top, 1L, talleM, negro, 3);
        Venta yaAnulada = new Venta(UUID.randomUUID(), HOY_ARG, ANTES, 18000, 18000, null);
        ReflectionTestUtils.setField(yaAnulada, "id", 50L);
        yaAnulada.agregarDetalle(new DetalleVenta(v1, 1));
        yaAnulada.anular(ANTES);

        when(ventaRepository.findDetalleById(50L)).thenReturn(Optional.of(yaAnulada));

        assertThatThrownBy(() -> service.anular(50L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(VentaService.YA_ANULADA);

        assertThat(v1.getStock()).isEqualTo(3);
        verifyNoInteractions(varianteRepository, prendaRepository);
    }

    @Test
    void anularVentaInexistenteDa404() {
        when(ventaRepository.findDetalleById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.anular(99L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("No existe la venta");
        verifyNoInteractions(varianteRepository, prendaRepository);
    }
}

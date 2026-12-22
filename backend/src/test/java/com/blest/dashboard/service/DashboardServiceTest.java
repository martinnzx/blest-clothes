package com.blest.dashboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Limit;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.publico.CatalogoService;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.PrendaRepository.PortadaDePrenda;
import com.blest.catalogo.repository.VarianteRepository;
import com.blest.dashboard.dto.AlertaStockResponse;
import com.blest.dashboard.dto.DashboardResponse;
import com.blest.dashboard.dto.VarianteEnAlertaResponse;
import com.blest.ventas.dto.ResumenVentasResponse;
import com.blest.ventas.repository.VentaRepository;
import com.blest.ventas.repository.VentaRepository.PrendaMasVendida;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    private static final Instant AHORA = Instant.parse("2026-12-22T15:00:00Z");

    @Mock
    private VarianteRepository varianteRepository;

    @Mock
    private VentaRepository ventaRepository;

    @Mock
    private PrendaRepository prendaRepository;

    private DashboardService service;

    @BeforeEach
    void configurar() {
        Clock reloj = Clock.fixed(AHORA, ZoneOffset.UTC);
        service = new DashboardService(varianteRepository, ventaRepository, prendaRepository, reloj);
    }

    private Prenda prendaConId(Long id, String nombre) {
        Prenda prenda = new Prenda(nombre, null, 18000, new Categoria("Tops"), AHORA);
        ReflectionTestUtils.setField(prenda, "id", id);
        return prenda;
    }

    private Variante varianteDe(Prenda prenda, String talle, String color, int stock) {
        Variante v = new Variante(new Talle(talle, 1), new Color(color, "#000000"), stock);
        prenda.agregarVariante(v);
        return v;
    }

    private PortadaDePrenda portada(Long prendaId, String clave) {
        return new PortadaDePrenda() {
            @Override
            public Long getPrendaId() {
                return prendaId;
            }

            @Override
            public String getClave() {
                return clave;
            }
        };
    }

    private PrendaMasVendida vendida(Long prendaId, String nombre, boolean activa, long unidades) {
        return new PrendaMasVendida() {
            @Override
            public Long getPrendaId() {
                return prendaId;
            }

            @Override
            public String getNombre() {
                return nombre;
            }

            @Override
            public boolean isActiva() {
                return activa;
            }

            @Override
            public long getUnidades() {
                return unidades;
            }
        };
    }

    @Test
    void dosPrendasConElMismoNombreSalenSeparadas() {
        Prenda primera = prendaConId(10L, "Top morley");
        Prenda segunda = prendaConId(20L, "Top morley");

        when(varianteRepository.buscarConStockHasta(CatalogoService.POCAS_UNIDADES)).thenReturn(List.of(
                varianteDe(primera, "S", "Negro", 1),
                varianteDe(segunda, "M", "Blanco", 2)));
        when(ventaRepository.resumirDesde(any())).thenReturn(new ResumenVentasResponse(0, 0));
        when(ventaRepository.buscarMasVendidas(any(), any())).thenReturn(List.of());
        when(prendaRepository.buscarPortadas(any())).thenReturn(List.of());

        DashboardResponse respuesta = service.obtener();

        assertThat(respuesta.alertas()).hasSize(2);
        assertThat(respuesta.alertas())
                .extracting(AlertaStockResponse::prendaId)
                .containsExactly(10L, 20L);
        assertThat(respuesta.alertas().get(0).variantes())
                .containsExactly(new VarianteEnAlertaResponse("S", "Negro", 1));
        assertThat(respuesta.alertas().get(1).variantes())
                .containsExactly(new VarianteEnAlertaResponse("M", "Blanco", 2));
    }

    @Test
    void porAgotarseVanAntesQueAgotadasYConservanOrdenInterno() {
        // Llegan en orden alfabético desde la base: Alfa (agotada), Beta (mixta 0 y 1), Gamma (agotada), Zeta (stock 2)
        Prenda alfa = prendaConId(1L, "Alfa");
        Prenda beta = prendaConId(2L, "Beta");
        Prenda gamma = prendaConId(3L, "Gamma");
        Prenda zeta = prendaConId(4L, "Zeta");

        when(varianteRepository.buscarConStockHasta(CatalogoService.POCAS_UNIDADES)).thenReturn(List.of(
                varianteDe(alfa, "S", "Negro", 0),
                varianteDe(beta, "S", "Negro", 0),
                varianteDe(beta, "M", "Negro", 1),
                varianteDe(gamma, "S", "Negro", 0),
                varianteDe(zeta, "L", "Blanco", 2)));
        when(ventaRepository.resumirDesde(any())).thenReturn(new ResumenVentasResponse(0, 0));
        when(ventaRepository.buscarMasVendidas(any(), any())).thenReturn(List.of());
        when(prendaRepository.buscarPortadas(any())).thenReturn(List.of());

        DashboardResponse respuesta = service.obtener();

        assertThat(respuesta.alertas())
                .extracting(AlertaStockResponse::nombre)
                .containsExactly("Beta", "Zeta", "Alfa", "Gamma");
    }

    @Test
    void sinAlertasNiVentasNoConsultaPortadas() {
        when(varianteRepository.buscarConStockHasta(anyInt())).thenReturn(List.of());
        when(ventaRepository.resumirDesde(any())).thenReturn(new ResumenVentasResponse(0, 0));
        when(ventaRepository.buscarMasVendidas(any(), any())).thenReturn(List.of());

        DashboardResponse respuesta = service.obtener();

        assertThat(respuesta.alertas()).isEmpty();
        assertThat(respuesta.masVendidas()).isEmpty();
        assertThat(respuesta.hoy()).isEqualTo(new ResumenVentasResponse(0, 0));
        assertThat(respuesta.mes()).isEqualTo(new ResumenVentasResponse(0, 0));
        verify(prendaRepository, never()).buscarPortadas(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void prendaEnAlertasYMasVendidasPidePortadaUnaSolaVezYLaUsaEnAmbasListas() {
        Prenda top = prendaConId(7L, "Top morley");

        when(varianteRepository.buscarConStockHasta(CatalogoService.POCAS_UNIDADES)).thenReturn(List.of(
                varianteDe(top, "S", "Negro", 1)));
        when(ventaRepository.resumirDesde(any())).thenReturn(new ResumenVentasResponse(1, 18000));
        when(ventaRepository.buscarMasVendidas(any(), any())).thenReturn(List.of(
                vendida(7L, "Top morley", true, 12L),
                vendida(8L, "Body encaje", false, 4L)));
        when(prendaRepository.buscarPortadas(any())).thenReturn(List.of(
                portada(7L, "foto-primera"),
                portada(7L, "foto-duplicada")));

        DashboardResponse respuesta = service.obtener();

        ArgumentCaptor<Collection<Long>> captor = ArgumentCaptor.forClass(Collection.class);
        verify(prendaRepository).buscarPortadas(captor.capture());
        assertThat(captor.getValue()).containsExactly(7L, 8L);

        assertThat(respuesta.alertas().getFirst().portadaUrl())
                .isEqualTo("/api/public/fotos/foto-primera-min.jpg");
        assertThat(respuesta.masVendidas().get(0).portadaUrl())
                .isEqualTo("/api/public/fotos/foto-primera-min.jpg");
        assertThat(respuesta.masVendidas().get(1).portadaUrl()).isNull();
        assertThat(respuesta.masVendidas().get(1).activa()).isFalse();
    }

    @Test
    void usaLaFechaDeArgentinaParaHoyYMes() {
        // 2027-01-01T01:00:00Z = 2026-12-31 22:00 en Argentina
        Clock reloj = Clock.fixed(Instant.parse("2027-01-01T01:00:00Z"), ZoneOffset.UTC);
        DashboardService servicioFinDeAnio = new DashboardService(
                varianteRepository, ventaRepository, prendaRepository, reloj);

        when(varianteRepository.buscarConStockHasta(CatalogoService.POCAS_UNIDADES)).thenReturn(List.of());
        when(ventaRepository.resumirDesde(any())).thenReturn(new ResumenVentasResponse(0, 0));
        when(ventaRepository.buscarMasVendidas(any(), any())).thenReturn(List.of());

        servicioFinDeAnio.obtener();

        verify(ventaRepository).resumirDesde(LocalDate.of(2026, 12, 31));
        verify(ventaRepository).resumirDesde(LocalDate.of(2026, 12, 1));
        verify(ventaRepository).buscarMasVendidas(LocalDate.of(2026, 12, 1), Limit.of(5));
    }
}

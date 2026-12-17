package com.blest.catalogo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Test unitario de las prendas. Los repositorios son dobles de Mockito y el reloj está fijo:
 * así se puede comprobar exactamente qué fechas se guardan.
 */
class PrendaServiceTest {

    private static final Instant AYER = Instant.parse("2026-12-16T15:00:00Z");
    private static final Instant HOY = Instant.parse("2026-12-17T15:00:00Z");

    private PrendaRepository prendaRepository;
    private CategoriaRepository categoriaRepository;
    private PrendaService service;

    private final Categoria tops = new Categoria("Tops");
    private final Categoria bodys = new Categoria("Bodys");

    @BeforeEach
    void setUp() {
        prendaRepository = mock(PrendaRepository.class);
        categoriaRepository = mock(CategoriaRepository.class);
        service = new PrendaService(prendaRepository, categoriaRepository, Clock.fixed(HOY, ZoneOffset.UTC));
        when(categoriaRepository.findById(1L)).thenReturn(Optional.of(tops));
        when(categoriaRepository.findById(2L)).thenReturn(Optional.of(bodys));
        when(prendaRepository.save(any(Prenda.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private PrendaRequest request(String nombre, String descripcion, String precio, Long categoriaId) {
        return new PrendaRequest(nombre, descripcion, new BigDecimal(precio), categoriaId);
    }

    // ---- Crear (CA-9) ----

    @Test
    void unaPrendaNuevaNaceInactivaConLaHoraDelReloj() {
        PrendaDetalleResponse creada = service.crear(request(" Top morley ", " Morley de algodón ", "18000", 1L));

        assertThat(creada.nombre()).isEqualTo("Top morley");
        assertThat(creada.descripcion()).isEqualTo("Morley de algodón");
        assertThat(creada.precio()).isEqualTo(18000);
        assertThat(creada.categoria().nombre()).isEqualTo("Tops");
        assertThat(creada.activa()).isFalse();
        assertThat(creada.creadoEn()).isEqualTo(HOY);
        assertThat(creada.actualizadoEn()).isEqualTo(HOY);
        assertThat(creada.variantes()).isEmpty();
        assertThat(creada.fotos()).isEmpty();
    }

    @Test
    void unaDescripcionVaciaSeGuardaComoSinDescripcion() {
        PrendaDetalleResponse creada = service.crear(request("Top", "   ", "1000", 1L));

        assertThat(creada.descripcion()).isNull();
    }

    @Test
    void siLaCategoriaYaNoExisteDa409YNoGuarda() {
        when(categoriaRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.crear(request("Top", null, "1000", 99L)))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(PrendaService.CATEGORIA_INEXISTENTE);
        verify(prendaRepository, never()).save(any());
    }

    // ---- Editar (CA-11) ----

    @Test
    void editarCambiaLosDatosYLaFechaDeModificacionPeroNoLaDeAlta() {
        Prenda top = new Prenda("Top", null, 1000, tops, AYER);
        when(prendaRepository.findDetalleById(7L)).thenReturn(Optional.of(top));

        PrendaDetalleResponse editada = service.editar(7L, request("Body morley", "Nuevo", "21000", 2L));

        assertThat(editada.nombre()).isEqualTo("Body morley");
        assertThat(editada.descripcion()).isEqualTo("Nuevo");
        assertThat(editada.precio()).isEqualTo(21000);
        assertThat(editada.categoria().nombre()).isEqualTo("Bodys");
        assertThat(editada.creadoEn()).isEqualTo(AYER);
        assertThat(editada.actualizadoEn()).isEqualTo(HOY);
    }

    @Test
    void editarUnaPrendaQueNoExisteDa404() {
        when(prendaRepository.findDetalleById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.editar(99L, request("Top", null, "1000", 1L)))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("No existe la prenda");
    }

    // ---- Detalle ----

    @Test
    void elDetalleMuestraLasVariantesPorTalleYDespuesPorColor() {
        Talle s = new Talle("S", 1);
        Talle m = new Talle("M", 2);
        Color negro = new Color("Negro", "#000000");
        Color blanco = new Color("Blanco", "#FFFFFF");
        Prenda top = new Prenda("Top", null, 1000, tops, AYER);
        top.agregarVariante(new Variante(m, negro, 0)); // se agregan desordenadas a propósito
        top.agregarVariante(new Variante(s, negro, 3));
        top.agregarVariante(new Variante(m, blanco, 5));
        when(prendaRepository.findDetalleById(7L)).thenReturn(Optional.of(top));

        PrendaDetalleResponse detalle = service.detalle(7L);

        assertThat(detalle.variantes())
                .extracting(v -> v.talle().nombre() + " " + v.color().nombre())
                .containsExactly("S Negro", "M Blanco", "M Negro");
    }

    @Test
    void elDetalleDeUnaPrendaQueNoExisteDa404() {
        when(prendaRepository.findDetalleById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.detalle(99L)).isInstanceOf(RecursoNoEncontradoException.class);
    }
}

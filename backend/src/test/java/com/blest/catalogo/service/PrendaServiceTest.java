package com.blest.catalogo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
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
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.ActivaRequest;
import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.dto.StockRequest;
import com.blest.catalogo.dto.VarianteRequest;
import com.blest.catalogo.dto.VarianteResponse;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DespuesDeTransaccion;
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
    private TalleRepository talleRepository;
    private ColorRepository colorRepository;
    private FotoService fotoService;
    private VariantesVendidas variantesVendidas;
    private DespuesDeTransaccion despues;
    private PrendaService service;

    private final Categoria tops = new Categoria("Tops");
    private final Categoria bodys = new Categoria("Bodys");

    @BeforeEach
    void setUp() {
        prendaRepository = mock(PrendaRepository.class);
        categoriaRepository = mock(CategoriaRepository.class);
        talleRepository = mock(TalleRepository.class);
        colorRepository = mock(ColorRepository.class);
        fotoService = mock(FotoService.class);
        variantesVendidas = mock(VariantesVendidas.class);
        despues = mock(DespuesDeTransaccion.class);
        service = new PrendaService(prendaRepository, categoriaRepository, talleRepository, colorRepository,
                fotoService, variantesVendidas, despues,
                Clock.fixed(HOY, ZoneOffset.UTC));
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

    // ---- Variantes (CA-12 a CA-16) ----

    /** El id lo pone Postgres; acá se fuerza para poder comparar y buscar por id. */
    private static <T> T conId(T entidad, long id) {
        ReflectionTestUtils.setField(entidad, "id", id);
        return entidad;
    }

    private final Talle s = conId(new Talle("S", 1), 1);
    private final Color negro = conId(new Color("Negro", "#000000"), 1);
    private final Color blanco = conId(new Color("Blanco", "#FFFFFF"), 2);

    /** Una prenda de AYER con una variante S negro (id 10) y stock 3. */
    private Prenda topConUnaVariante() {
        Prenda top = new Prenda("Top", null, 1000, tops, AYER);
        top.agregarVariante(conId(new Variante(s, negro, 3), 10));
        when(prendaRepository.findDetalleById(7L)).thenReturn(Optional.of(top));
        when(talleRepository.findById(1L)).thenReturn(Optional.of(s));
        when(colorRepository.findById(1L)).thenReturn(Optional.of(negro));
        when(colorRepository.findById(2L)).thenReturn(Optional.of(blanco));
        return top;
    }

    @Test
    void agregaUnaVarianteYCuentaComoModificacionDeLaPrenda() {
        Prenda top = topConUnaVariante();

        VarianteResponse agregada = service.agregarVariante(7L, new VarianteRequest(1L, 2L, new BigDecimal("5")));

        assertThat(agregada.talle().nombre()).isEqualTo("S");
        assertThat(agregada.color().nombre()).isEqualTo("Blanco");
        assertThat(agregada.stock()).isEqualTo(5);
        assertThat(top.getVariantes()).hasSize(2);
        assertThat(top.getActualizadoEn()).isEqualTo(HOY);
    }

    @Test
    void noAgregaUnaCombinacionDeTalleYColorQueYaExiste() { // CA-13
        Prenda top = topConUnaVariante();

        assertThatThrownBy(() -> service.agregarVariante(7L, new VarianteRequest(1L, 1L, BigDecimal.ONE)))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Esa combinación de talle y color ya existe");
        assertThat(top.getVariantes()).hasSize(1);
    }

    @Test
    void siElTalleYaNoExisteDa409() {
        topConUnaVariante();
        when(talleRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.agregarVariante(7L, new VarianteRequest(99L, 1L, BigDecimal.ONE)))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(PrendaService.TALLE_INEXISTENTE);
    }

    @Test
    void cambiaElStock() { // CA-14
        Prenda top = topConUnaVariante();

        VarianteResponse cambiada = service.cambiarStock(7L, 10L, new StockRequest(new BigDecimal("8"), new BigDecimal("3")));

        assertThat(cambiada.stock()).isEqualTo(8);
        assertThat(top.getActualizadoEn()).isEqualTo(HOY);
    }

    @Test
    void unaVarianteDeOtraPrendaDa404() { // ruta anidada
        topConUnaVariante();

        assertThatThrownBy(() -> service.cambiarStock(7L, 99L, new StockRequest(BigDecimal.ONE, BigDecimal.ONE)))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("No existe la variante");
    }

    @Test
    void quitaUnaVarianteDeUnaPrendaInactiva() { // CA-16
        Prenda top = topConUnaVariante();

        service.quitarVariante(7L, 10L);

        assertThat(top.getVariantes()).isEmpty();
    }

    @Test
    void noQuitaLaUltimaVarianteDeUnaPrendaActiva() { // CA-25
        Prenda top = topConUnaVariante();
        ReflectionTestUtils.setField(top, "activa", true);

        assertThatThrownBy(() -> service.quitarVariante(7L, 10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(PrendaService.ULTIMA_VARIANTE);
        assertThat(top.getVariantes()).hasSize(1);
    }

    // ---- Activar y desactivar (CA-23 a CA-26) ----

    @Test
    void sinFotosNiVariantesNoSeActivaYDiceLoQueFalta() { // CA-24
        Prenda top = new Prenda("Top", null, 1000, tops, AYER);
        when(prendaRepository.findDetalleById(7L)).thenReturn(Optional.of(top));

        assertThatThrownBy(() -> service.cambiarActiva(7L, new ActivaRequest(true)))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Para activarla le falta al menos 1 foto y al menos 1 variante.");
        assertThat(top.isActiva()).isFalse();
    }

    @Test
    void conVarianteYSinFotoDiceQueLeFaltaLaFoto() { // CA-24
        topConUnaVariante();

        assertThatThrownBy(() -> service.cambiarActiva(7L, new ActivaRequest(true)))
                .hasMessage("Para activarla le falta al menos 1 foto.");
    }

    @Test
    void conFotoYVarianteSeActiva() { // CA-23
        Prenda top = topConUnaVariante();
        top.agregarFoto(new FotoPrenda("portada", 1));

        PrendaDetalleResponse activa = service.cambiarActiva(7L, new ActivaRequest(true));

        assertThat(activa.activa()).isTrue();
        assertThat(activa.actualizadoEn()).isEqualTo(HOY);
    }

    @Test
    void desactivarConservaTodo() { // CA-26
        Prenda top = topConUnaVariante();
        top.agregarFoto(new FotoPrenda("portada", 1));
        ReflectionTestUtils.setField(top, "activa", true);

        PrendaDetalleResponse inactiva = service.cambiarActiva(7L, new ActivaRequest(false));

        assertThat(inactiva.activa()).isFalse();
        assertThat(inactiva.variantes()).hasSize(1);
        assertThat(inactiva.fotos()).hasSize(1);
    }

    // ---- Borrar (CA-27) ----

    @Test
    void noBorraUnaPrendaActiva() {
        Prenda top = topConUnaVariante();
        ReflectionTestUtils.setField(top, "activa", true);

        assertThatThrownBy(() -> service.borrar(7L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Desactivala antes de borrarla");
        verify(prendaRepository, never()).delete(any(Prenda.class));
    }

    // ---- Bloqueo: dos pedidos a la vez sobre la misma prenda (hallazgo del code review) ----

    @Test
    void lasModificacionesBloqueanLaPrendaAntesDeLeerla() {
        topConUnaVariante();

        service.cambiarStock(7L, 10L, new StockRequest(new BigDecimal("4"), new BigDecimal("3")));

        InOrder orden = inOrder(prendaRepository);
        orden.verify(prendaRepository).bloquear(7L);
        orden.verify(prendaRepository).findDetalleById(7L);
    }

    @Test
    void verElDetalleNoBloquea() {
        topConUnaVariante();

        service.detalle(7L);

        verify(prendaRepository, never()).bloquear(any());
    }

    @Test
    void borraUnaPrendaInactivaYSusArchivosDespuesDelCommit() {
        Prenda top = topConUnaVariante();
        top.agregarFoto(new FotoPrenda("foto-1", 1));
        top.agregarFoto(new FotoPrenda("foto-2", 2));

        service.borrar(7L);

        verify(prendaRepository).delete(top);
        verify(fotoService, never()).borrarArchivos(any()); // todavía no: recién después del commit
        ArgumentCaptor<Runnable> accion = ArgumentCaptor.forClass(Runnable.class);
        verify(despues).alConfirmar(accion.capture());

        accion.getValue().run(); // lo que haría Spring al confirmar

        verify(fotoService).borrarArchivos("foto-1");
        verify(fotoService).borrarArchivos("foto-2");
    }

    // ---- Proteger lo vendido (CA-23, CA-24) ----

    @Test
    void noBorraUnaPrendaConVentas() {
        topConUnaVariante();
        when(variantesVendidas.seVendioAlguna(7L)).thenReturn(true);

        assertThatThrownBy(() -> service.borrar(7L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Esta prenda tiene ventas, así que no se puede borrar. Dejala inactiva.");
        verify(prendaRepository, never()).delete(any(Prenda.class));
    }

    @Test
    void noQuitaUnaVarianteConVentasInclusoSiEsLaUltimaDeUnaPrendaActiva() {
        Prenda top = topConUnaVariante();
        ReflectionTestUtils.setField(top, "activa", true);
        when(variantesVendidas.seVendio(10L)).thenReturn(true);

        assertThatThrownBy(() -> service.quitarVariante(7L, 10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Esta variante tiene ventas, así que no se puede quitar. Dejá su stock en 0.");
        assertThat(top.getVariantes()).hasSize(1);
    }
}

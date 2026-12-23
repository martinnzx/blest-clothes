package com.blest.catalogo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.endsWith;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.dto.OrdenFotosRequest;
import com.blest.catalogo.foto.FotoStorage;
import com.blest.catalogo.foto.ProcesadorImagen;
import com.blest.catalogo.foto.ProcesadorImagen.ImagenProcesada;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DatosInvalidosException;
import com.blest.shared.DespuesDeTransaccion;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Test unitario de las fotos. Todo lo de afuera es un doble: el repositorio, el disco (FotoStorage),
 * el procesador y DespuesDeTransaccion, cuyas acciones se capturan para correrlas a mano.
 */
class FotoServiceTest {

    private static final Instant HOY = Instant.parse("2026-12-17T15:00:00Z");

    private PrendaRepository repository;
    private FotoStorage storage;
    private ProcesadorImagen procesador;
    private DespuesDeTransaccion despues;
    private FotoService service;
    private Prenda prenda;

    private final MockMultipartFile archivo = new MockMultipartFile("archivo", "foto.jpg", "image/jpeg", new byte[] { 1 });

    @BeforeEach
    void setUp() {
        repository = mock(PrendaRepository.class);
        storage = mock(FotoStorage.class);
        procesador = mock(ProcesadorImagen.class);
        despues = mock(DespuesDeTransaccion.class);
        service = new FotoService(repository, storage, procesador, despues, Clock.fixed(HOY, ZoneOffset.UTC));

        prenda = new Prenda("Top", null, 1000, new Categoria("Tops"), Instant.parse("2026-01-01T00:00:00Z"));
        when(repository.findDetalleById(7L)).thenReturn(Optional.of(prenda));
        when(procesador.procesar(any())).thenReturn(new ImagenProcesada(new byte[] { 2 }, new byte[] { 4 }, new byte[] { 3 }));
    }

    /** Agrega fotos con ids 1, 2, 3... y orden 1, 2, 3... */
    private void conFotos(int cantidad) {
        for (int i = 1; i <= cantidad; i++) {
            FotoPrenda foto = new FotoPrenda("clave-" + i, i);
            ReflectionTestUtils.setField(foto, "id", (long) i);
            prenda.agregarFoto(foto);
        }
    }

    /** La acción que el service dejó anotada en DespuesDeTransaccion. */
    private Runnable accionAnotada(boolean alConfirmar) {
        ArgumentCaptor<Runnable> accion = ArgumentCaptor.forClass(Runnable.class);
        if (alConfirmar) {
            verify(despues).alConfirmar(accion.capture());
        } else {
            verify(despues).alDeshacer(accion.capture());
        }
        return accion.getValue();
    }

    // ---- Subir ----

    @Test
    void subirBloqueaLaPrendaAntesDeContarSusFotos() { // hallazgo del code review: dos subidas a la vez
        service.subir(7L, archivo);

        InOrder orden = inOrder(repository);
        orden.verify(repository).bloquear(7L);
        orden.verify(repository).findDetalleById(7L);
    }

    @Test
    void subeLaFotoAlFinalConSusDosArchivos() {
        conFotos(2);

        FotoResponse subida = service.subir(7L, archivo);

        assertThat(subida.orden()).isEqualTo(3);
        assertThat(subida.url()).startsWith("/api/public/fotos/").endsWith(".jpg");
        assertThat(subida.urlMiniatura()).endsWith("-min.jpg");
        verify(storage).guardar(endsWith("-med.jpg"), any());
        verify(storage).guardar(endsWith("-min.jpg"), any());
        assertThat(prenda.getFotos()).hasSize(3);
        assertThat(prenda.getActualizadoEn()).isEqualTo(HOY);
    }

    @Test
    void conOchoFotosNoDejaSubirOtraNiLaProcesa() { // CA-19
        conFotos(8);

        assertThatThrownBy(() -> service.subir(7L, archivo))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("La prenda ya tiene 8 fotos, el máximo. Borrá una para agregar otra.");
        verifyNoInteractions(procesador, storage);
    }

    @Test
    void unArchivoQueNoEsUnaImagenNoGuardaNada() { // CA-18
        when(procesador.procesar(any())).thenThrow(new DatosInvalidosException("El archivo no es una imagen JPEG o PNG."));

        assertThatThrownBy(() -> service.subir(7L, archivo)).isInstanceOf(DatosInvalidosException.class);
        verifyNoInteractions(storage);
        assertThat(prenda.getFotos()).isEmpty();
    }

    @Test
    void unArchivoVacioDa400() {
        MockMultipartFile vacio = new MockMultipartFile("archivo", "foto.jpg", "image/jpeg", new byte[0]);

        assertThatThrownBy(() -> service.subir(7L, vacio))
                .isInstanceOf(DatosInvalidosException.class)
                .hasMessage("El archivo está vacío.");
    }

    @Test
    void siLaTransaccionFallaSeBorranLosArchivosSubidos() { // compensación
        doThrow(new RuntimeException("la base se cayó")).when(repository).flush();

        assertThatThrownBy(() -> service.subir(7L, archivo)).hasMessage("la base se cayó");
        verify(storage, never()).borrar(anyString()); // todavía no: recién cuando termine la transacción

        accionAnotada(false).run(); // lo que haría Spring al hacer rollback

        ArgumentCaptor<String> guardados = ArgumentCaptor.forClass(String.class);
        verify(storage, times(3)).guardar(guardados.capture(), any());
        guardados.getAllValues().forEach(nombre -> verify(storage).borrar(nombre));
    }

    // ---- Reordenar (CA-20) ----

    @Test
    void reordenaYLaPrimeraPasaASerLaPortada() {
        conFotos(3);

        List<FotoResponse> fotos = service.reordenar(7L, new OrdenFotosRequest(List.of(3L, 1L, 2L)));

        assertThat(fotos).extracting(FotoResponse::id).containsExactly(3L, 1L, 2L);
        assertThat(fotos).extracting(FotoResponse::orden).containsExactly(1, 2, 3);
    }

    @Test
    void reordenarConUnaListaIncompletaDa409() {
        conFotos(3);

        assertThatThrownBy(() -> service.reordenar(7L, new OrdenFotosRequest(List.of(3L, 1L))))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(FotoService.LISTA_DESACTUALIZADA);
    }

    // ---- Borrar (CA-21, CA-25) ----

    @Test
    void borraLaFotoRenumeraLasQueQuedanYBorraLosArchivosDespuesDelCommit() {
        conFotos(3);

        service.borrar(7L, 1L); // borra la portada

        assertThat(prenda.getFotos()).extracting(FotoPrenda::getClave, FotoPrenda::getOrden)
                .containsExactlyInAnyOrder(
                        tuple("clave-2", 1), // pasa a ser la portada
                        tuple("clave-3", 2));
        verify(storage, never()).borrar(anyString()); // todavía no: recién después del commit

        accionAnotada(true).run(); // lo que haría Spring al confirmar

        verify(storage).borrar("clave-1.jpg");
        verify(storage).borrar("clave-1-med.jpg");
        verify(storage).borrar("clave-1-min.jpg");
    }

    @Test
    void noBorraLaUltimaFotoDeUnaPrendaActiva() {
        conFotos(1);
        ReflectionTestUtils.setField(prenda, "activa", true);

        assertThatThrownBy(() -> service.borrar(7L, 1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(FotoService.ULTIMA_FOTO);
        assertThat(prenda.getFotos()).hasSize(1);
    }

    @Test
    void borrarUnaFotoQueNoEsDeLaPrendaDa404() {
        conFotos(1);

        assertThatThrownBy(() -> service.borrar(7L, 99L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessage("No existe la foto");
    }
}

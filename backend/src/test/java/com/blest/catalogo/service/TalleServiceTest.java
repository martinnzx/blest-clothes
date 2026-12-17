package com.blest.catalogo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.dto.OrdenTallesRequest;
import com.blest.catalogo.dto.TalleRequest;
import com.blest.catalogo.dto.TalleResponse;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/** Test unitario de las reglas de los talles. El repositorio es un doble de Mockito. */
class TalleServiceTest {

    private TalleRepository repository;
    private TalleService service;

    @BeforeEach
    void setUp() {
        repository = mock(TalleRepository.class);
        service = new TalleService(repository);
    }

    /** Un talle "como si viniera de la base": el id lo pone Postgres, así que acá se fuerza. */
    private Talle talle(long id, String nombre, int orden) {
        Talle talle = new Talle(nombre, orden);
        ReflectionTestUtils.setField(talle, "id", id);
        return talle;
    }

    // ---- Crear ----

    @Test
    void unTalleNuevoVaAlFinal() {
        when(repository.maxOrden()).thenReturn(11);
        when(repository.save(any(Talle.class))).thenAnswer(inv -> inv.getArgument(0));

        TalleResponse creado = service.crear(new TalleRequest(" XXL "));

        assertThat(creado.nombre()).isEqualTo("XXL");
        assertThat(creado.orden()).isEqualTo(12);
    }

    @Test
    void noCreaUnTalleConUnNombreQueYaExiste() {
        when(repository.existsByNombreIgnoreCase("m")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(new TalleRequest("m")))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Ya existe un talle con ese nombre");
        verify(repository, never()).save(any());
    }

    // ---- Renombrar ----

    @Test
    void renombraElTalle() {
        Talle unico = talle(5, "Único", 5);
        when(repository.findById(5L)).thenReturn(Optional.of(unico));

        service.renombrar(5L, new TalleRequest("Talle único"));

        assertThat(unico.getNombre()).isEqualTo("Talle único");
    }

    @Test
    void renombrarUnTalleQueNoExisteDa404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.renombrar(99L, new TalleRequest("XXL")))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    // ---- Reordenar (CA-6) ----

    @Test
    void reordenaSegunLaListaDeIds() {
        Talle s = talle(1, "S", 1);
        Talle m = talle(2, "M", 2);
        Talle l = talle(3, "L", 3);
        when(repository.findAllByOrderByOrdenAsc()).thenReturn(List.of(s, m, l));

        service.reordenar(new OrdenTallesRequest(List.of(3L, 1L, 2L)));

        assertThat(l.getOrden()).isEqualTo(1);
        assertThat(s.getOrden()).isEqualTo(2);
        assertThat(m.getOrden()).isEqualTo(3);
    }

    @Test
    void siFaltaUnTalleEnLaListaNoReordenaNada() {
        Talle s = talle(1, "S", 1);
        Talle m = talle(2, "M", 2);
        when(repository.findAllByOrderByOrdenAsc()).thenReturn(List.of(s, m));

        assertThatThrownBy(() -> service.reordenar(new OrdenTallesRequest(List.of(2L))))
                .isInstanceOf(ConflictoException.class)
                .hasMessage(TalleService.LISTA_DESACTUALIZADA);
        assertThat(s.getOrden()).isEqualTo(1);
        assertThat(m.getOrden()).isEqualTo(2);
    }

    @Test
    void unIdRepetidoOQueNoExisteTambienDa409() {
        when(repository.findAllByOrderByOrdenAsc()).thenReturn(List.of(talle(1, "S", 1), talle(2, "M", 2)));

        assertThatThrownBy(() -> service.reordenar(new OrdenTallesRequest(List.of(1L, 1L))))
                .isInstanceOf(ConflictoException.class);
        assertThatThrownBy(() -> service.reordenar(new OrdenTallesRequest(List.of(1L, 99L))))
                .isInstanceOf(ConflictoException.class);
    }

    // ---- Borrar (CA-6) ----

    @Test
    void borraUnTalleQueNoSeUsa() {
        Talle t46 = talle(11, "46", 11);
        when(repository.findById(11L)).thenReturn(Optional.of(t46));
        when(repository.contarVariantes(11L)).thenReturn(0L);

        service.borrar(11L);

        verify(repository).delete(t46);
    }

    @Test
    void noBorraUnTalleEnUsoYDiceEnCuantasVariantesEsta() {
        when(repository.findById(1L)).thenReturn(Optional.of(talle(1, "S", 1)));
        when(repository.contarVariantes(1L)).thenReturn(4L, 1L);

        assertThatThrownBy(() -> service.borrar(1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("No se puede borrar: está en 4 variantes");
        assertThatThrownBy(() -> service.borrar(1L))
                .hasMessage("No se puede borrar: está en 1 variante");
        verify(repository, never()).delete(any());
    }
}

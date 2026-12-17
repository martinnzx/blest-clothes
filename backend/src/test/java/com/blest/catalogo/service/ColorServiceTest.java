package com.blest.catalogo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.blest.catalogo.domain.Color;
import com.blest.catalogo.dto.ColorRequest;
import com.blest.catalogo.dto.ColorResponse;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/** Test unitario de las reglas de los colores. El repositorio es un doble de Mockito. */
class ColorServiceTest {

    private ColorRepository repository;
    private ColorService service;

    @BeforeEach
    void setUp() {
        repository = mock(ColorRepository.class);
        service = new ColorService(repository);
    }

    @Test
    void creaElColorConLaMuestraEnMayusculas() {
        when(repository.save(any(Color.class))).thenAnswer(inv -> inv.getArgument(0));

        ColorResponse creado = service.crear(new ColorRequest(" Celeste ", "#a7d8f0"));

        assertThat(creado.nombre()).isEqualTo("Celeste");
        assertThat(creado.hex()).isEqualTo("#A7D8F0");
        assertThat(creado.cantidadVariantes()).isZero();
    }

    @Test
    void noCreaUnColorConUnNombreQueYaExiste() {
        when(repository.existsByNombreIgnoreCase("negro")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(new ColorRequest("negro", "#000000")))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Ya existe un color con ese nombre");
        verify(repository, never()).save(any());
    }

    @Test
    void editaElNombreYLaMuestraJuntos() {
        Color rosa = new Color("Rosa", "#F4A6C0");
        when(repository.findById(1L)).thenReturn(Optional.of(rosa));

        service.editar(1L, new ColorRequest("Rosa chicle", "#ff69b4"));

        assertThat(rosa.getNombre()).isEqualTo("Rosa chicle");
        assertThat(rosa.getHex()).isEqualTo("#FF69B4");
    }

    @Test
    void noEditaConElNombreDeOtroColor() {
        Color rosa = new Color("Rosa", "#F4A6C0");
        when(repository.findById(1L)).thenReturn(Optional.of(rosa));
        when(repository.existsByNombreIgnoreCaseAndIdNot("Lila", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.editar(1L, new ColorRequest("Lila", "#C8A2C8")))
                .isInstanceOf(ConflictoException.class);
        assertThat(rosa.getNombre()).isEqualTo("Rosa");
        assertThat(rosa.getHex()).isEqualTo("#F4A6C0");
    }

    @Test
    void editarUnColorQueNoExisteDa404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.editar(99L, new ColorRequest("Celeste", "#A7D8F0")))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void borraUnColorQueNoSeUsa() {
        Color uva = new Color("Uva", "#5B2A5E");
        when(repository.findById(1L)).thenReturn(Optional.of(uva));
        when(repository.contarVariantes(1L)).thenReturn(0L);

        service.borrar(1L);

        verify(repository).delete(uva);
    }

    @Test
    void noBorraUnColorEnUsoYDiceEnCuantasVariantesEsta() {
        when(repository.findById(1L)).thenReturn(Optional.of(new Color("Negro", "#000000")));
        when(repository.contarVariantes(1L)).thenReturn(2L);

        assertThatThrownBy(() -> service.borrar(1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("No se puede borrar: está en 2 variantes");
        verify(repository, never()).delete(any());
    }
}

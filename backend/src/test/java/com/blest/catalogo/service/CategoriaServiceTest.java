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
import org.mockito.ArgumentCaptor;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.dto.CategoriaRequest;
import com.blest.catalogo.dto.CategoriaResponse;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/** Test unitario de las reglas de las categorías. El repositorio es un doble de Mockito. */
class CategoriaServiceTest {

    private CategoriaRepository repository;
    private CategoriaService service;

    @BeforeEach
    void setUp() {
        repository = mock(CategoriaRepository.class);
        service = new CategoriaService(repository);
    }

    // ---- Crear (CA-2) ----

    @Test
    void creaLaCategoriaSinLosEspaciosAlrededor() {
        when(repository.save(any(Categoria.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoriaResponse creada = service.crear(new CategoriaRequest("  Remeras  "));

        ArgumentCaptor<Categoria> guardada = ArgumentCaptor.forClass(Categoria.class);
        verify(repository).save(guardada.capture());
        assertThat(guardada.getValue().getNombre()).isEqualTo("Remeras");
        assertThat(creada.cantidadPrendas()).isZero();
    }

    @Test
    void noCreaUnaCategoriaConUnNombreQueYaExiste() {
        when(repository.existsByNombreIgnoreCase("tops")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(new CategoriaRequest("tops")))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Ya existe una categoría con ese nombre");
        verify(repository, never()).save(any());
    }

    // ---- Renombrar (CA-3) ----

    @Test
    void renombraLaCategoria() {
        Categoria tops = new Categoria("Tops");
        when(repository.findById(1L)).thenReturn(Optional.of(tops));
        when(repository.contarPrendas(1L)).thenReturn(3L);

        CategoriaResponse renombrada = service.renombrar(1L, new CategoriaRequest("Remeras"));

        assertThat(tops.getNombre()).isEqualTo("Remeras");
        assertThat(renombrada.cantidadPrendas()).isEqualTo(3);
    }

    @Test
    void noRenombraConElNombreDeOtraCategoria() {
        Categoria tops = new Categoria("Tops");
        when(repository.findById(1L)).thenReturn(Optional.of(tops));
        when(repository.existsByNombreIgnoreCaseAndIdNot("jeans", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.renombrar(1L, new CategoriaRequest("jeans")))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("Ya existe una categoría con ese nombre");
        assertThat(tops.getNombre()).isEqualTo("Tops");
    }

    @Test
    void renombrarUnaCategoriaQueNoExisteDa404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.renombrar(99L, new CategoriaRequest("Remeras")))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    // ---- Borrar (CA-4) ----

    @Test
    void borraUnaCategoriaSinPrendas() {
        Categoria bodys = new Categoria("Bodys");
        when(repository.findById(1L)).thenReturn(Optional.of(bodys));
        when(repository.contarPrendas(1L)).thenReturn(0L);

        service.borrar(1L);

        verify(repository).delete(bodys);
    }

    @Test
    void noBorraUnaCategoriaConPrendasYDiceCuantasTiene() {
        when(repository.findById(1L)).thenReturn(Optional.of(new Categoria("Tops")));
        when(repository.contarPrendas(1L)).thenReturn(3L);

        assertThatThrownBy(() -> service.borrar(1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessage("No se puede borrar: tiene 3 prendas");
        verify(repository, never()).delete(any());
    }

    @Test
    void elMensajeDeUnaSolaPrendaVaEnSingular() {
        when(repository.findById(1L)).thenReturn(Optional.of(new Categoria("Tops")));
        when(repository.contarPrendas(1L)).thenReturn(1L);

        assertThatThrownBy(() -> service.borrar(1L))
                .hasMessage("No se puede borrar: tiene 1 prenda");
    }
}

package com.blest.catalogo.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.RecursoNoEncontradoException;

/** Cómo el catálogo traduce el stock a "hay", "quedan pocas" y "sin stock" (RN-2, RN-3, RN-4). */
class CatalogoServiceTest {

    private static final Instant AYER = Instant.parse("2026-12-17T12:00:00Z");

    private PrendaRepository repository;
    private CatalogoService service;

    private final Talle s = new Talle("S", 1);
    private final Talle m = new Talle("M", 2);
    private final Color negro = new Color("Negro", "#000000");
    private final Color blanco = new Color("Blanco", "#FFFFFF");

    @BeforeEach
    void preparar() {
        repository = mock(PrendaRepository.class);
        service = new CatalogoService(repository, mock(CategoriaRepository.class), mock(TalleRepository.class),
                mock(ColorRepository.class));
    }

    @Test
    void disponibleYPocasUnidadesSegunElStock() { // RN-4: el umbral es 2
        assertThat(CatalogoService.disponible(0)).isFalse();
        assertThat(CatalogoService.pocasUnidades(0)).isFalse();

        assertThat(CatalogoService.disponible(1)).isTrue();
        assertThat(CatalogoService.pocasUnidades(1)).isTrue();

        assertThat(CatalogoService.disponible(2)).isTrue();
        assertThat(CatalogoService.pocasUnidades(2)).isTrue();

        assertThat(CatalogoService.disponible(3)).isTrue();
        assertThat(CatalogoService.pocasUnidades(3)).isFalse();
    }

    @Test
    void elDetalleTraduceElStockYOrdenaLasVariantes() { // CA-17, CA-18, CA-20
        Prenda top = prenda(true);
        top.agregarVariante(new Variante(m, negro, 5));
        top.agregarVariante(new Variante(s, negro, 0));
        top.agregarVariante(new Variante(s, blanco, 1));
        when(repository.findDetalleById(7L)).thenReturn(Optional.of(top));

        PrendaPublicaDetalle detalle = service.detalle(7L);

        assertThat(detalle.categoria()).isEqualTo("Tops");
        assertThat(detalle.sinStock()).isFalse();
        assertThat(detalle.variantes())
                .extracting(VariantePublica::talle, VariantePublica::color,
                        VariantePublica::disponible, VariantePublica::pocasUnidades)
                .containsExactly(
                        tuple("S", "Blanco", true, true),
                        tuple("S", "Negro", false, false),
                        tuple("M", "Negro", true, false));
    }

    @Test
    void unaPrendaSinStockEnNingunaVarianteQuedaSinStock() { // CA-21, RN-3
        Prenda top = prenda(true);
        top.agregarVariante(new Variante(s, negro, 0));
        top.agregarVariante(new Variante(m, negro, 0));
        when(repository.findDetalleById(7L)).thenReturn(Optional.of(top));

        assertThat(service.detalle(7L).sinStock()).isTrue();
    }

    @Test
    void unaPrendaInactivaDa404IgualQueUnaQueNoExiste() { // CA-25, RN-1
        when(repository.findDetalleById(7L)).thenReturn(Optional.of(prenda(false)));
        when(repository.findDetalleById(8L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.detalle(7L)).isInstanceOf(RecursoNoEncontradoException.class);
        assertThatThrownBy(() -> service.detalle(8L)).isInstanceOf(RecursoNoEncontradoException.class);
    }

    private Prenda prenda(boolean activa) {
        Prenda prenda = new Prenda("Top morley", "De algodón", 18000, new Categoria("Tops"), AYER);
        ReflectionTestUtils.setField(prenda, "id", 7L);
        if (activa) {
            prenda.cambiarActiva(true, AYER);
        }
        return prenda;
    }
}

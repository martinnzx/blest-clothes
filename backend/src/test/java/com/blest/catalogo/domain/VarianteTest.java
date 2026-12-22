package com.blest.catalogo.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class VarianteTest {

    private Variante varianteConStock(int stock) {
        return new Variante(new Talle("M", 2), new Color("Negro", "#000000"), stock);
    }

    @Test
    void descontarBajaElStock() {
        Variante variante = varianteConStock(5);

        variante.descontar(2);
        assertThat(variante.getStock()).isEqualTo(3);

        variante.descontar(3);
        assertThat(variante.getStock()).isZero();
    }

    @Test
    void descontarDeMasLanzaExcepcionYNoCambiaElStock() {
        Variante variante = varianteConStock(2);

        assertThatThrownBy(() -> variante.descontar(3))
                .isInstanceOf(IllegalStateException.class);
        assertThat(variante.getStock()).isEqualTo(2);
    }

    @Test
    void reponerSumaAlStock() {
        Variante variante = varianteConStock(0);

        variante.reponer(4);

        assertThat(variante.getStock()).isEqualTo(4);
    }

    @Test
    void rechazaCantidadesNoPositivas() {
        Variante variante = varianteConStock(5);

        assertThatThrownBy(() -> variante.descontar(0))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> variante.descontar(-1))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> variante.reponer(0))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> variante.reponer(-2))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(variante.getStock()).isEqualTo(5);
    }
}

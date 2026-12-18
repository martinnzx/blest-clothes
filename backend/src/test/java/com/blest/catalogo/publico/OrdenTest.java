package com.blest.catalogo.publico;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

/** Cómo se lee el orden de la URL (HU-003.3). */
class OrdenTest {

    private final OrdenConverter converter = new OrdenConverter();

    @Test
    void convierteLosTextosDeLaUrl() {
        assertThat(converter.convert("nuevas")).isEqualTo(Orden.NUEVAS);
        assertThat(converter.convert("precio-asc")).isEqualTo(Orden.PRECIO_ASC);
        assertThat(converter.convert("precio-desc")).isEqualTo(Orden.PRECIO_DESC);
    }

    @Test
    void rechazaUnTextoDesconocidoOElNombreDelEnum() {
        assertThatThrownBy(() -> converter.convert("baratas")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> converter.convert("PRECIO_ASC")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void cadaOrdenSabeComoSeEscribeEnLaUrl() {
        for (Orden orden : Orden.values()) {
            assertThat(Orden.desde(orden.valor())).isEqualTo(orden);
        }
    }
}

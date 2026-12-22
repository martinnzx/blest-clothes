package com.blest.ventas.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import com.blest.shared.ZonaNegocio;
import com.blest.ventas.controller.PeriodoConverter;

/**
 * Fechas de inicio de cada período (CA-17, RN-6) y conversión desde la URL.
 */
class PeriodoTest {

    private final PeriodoConverter converter = new PeriodoConverter();

    @Test
    void unLunesLaSemanaArrancaEseMismoDia() {
        LocalDate lunes = LocalDate.of(2026, 12, 21);

        assertThat(Periodo.HOY.desde(lunes)).isEqualTo(lunes);
        assertThat(Periodo.SEMANA.desde(lunes)).isEqualTo(lunes);
        assertThat(Periodo.MES.desde(lunes)).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(Periodo.TODAS.desde(lunes)).isEqualTo(LocalDate.of(1, 1, 1));
    }

    @Test
    void unDomingoLaSemanaArrancaElLunesAnterior() {
        LocalDate domingo = LocalDate.of(2026, 12, 27);

        assertThat(Periodo.HOY.desde(domingo)).isEqualTo(domingo);
        assertThat(Periodo.SEMANA.desde(domingo)).isEqualTo(LocalDate.of(2026, 12, 21));
        assertThat(Periodo.MES.desde(domingo)).isEqualTo(LocalDate.of(2026, 12, 1));
    }

    @Test
    void elDiaUnoDelMesYUnaSemanaQueCruzaDeMes() {
        // 2026-12-01 es martes: el lunes de esa semana es 2026-11-30
        LocalDate primero = LocalDate.of(2026, 12, 1);
        assertThat(Periodo.MES.desde(primero)).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(Periodo.SEMANA.desde(primero)).isEqualTo(LocalDate.of(2026, 11, 30));

        // 2026-12-03 es jueves: su semana también arranca en noviembre
        LocalDate jueves = LocalDate.of(2026, 12, 3);
        assertThat(Periodo.SEMANA.desde(jueves)).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(Periodo.MES.desde(jueves)).isEqualTo(LocalDate.of(2026, 12, 1));
    }

    @Test
    void aLasVeintidosDeArgentinaTodaviaEsEseDiaAunqueEnUtcYaSeaManana() {
        Clock reloj = Clock.fixed(Instant.parse("2026-12-22T01:00:00Z"), ZoneOffset.UTC);

        LocalDate hoy = ZonaNegocio.hoy(reloj);

        assertThat(hoy).isEqualTo(LocalDate.of(2026, 12, 21));
        assertThat(Periodo.HOY.desde(hoy)).isEqualTo(LocalDate.of(2026, 12, 21));
    }

    @Test
    void convierteLosTextosDeLaUrlYRechazaDesconocidos() {
        for (Periodo periodo : Periodo.values()) {
            assertThat(converter.convert(periodo.valor())).isEqualTo(periodo);
        }

        assertThatThrownBy(() -> converter.convert("anio")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> converter.convert("HOY")).isInstanceOf(IllegalArgumentException.class);
    }
}

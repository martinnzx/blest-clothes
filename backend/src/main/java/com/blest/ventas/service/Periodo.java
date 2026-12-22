package com.blest.ventas.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.Arrays;

/**
 * Períodos de filtro del listado y resumen de ventas (CA-17, RN-6).
 * En la URL se escriben en minúscula (?periodo=semana). La semana arranca el lunes.
 */
public enum Periodo {

    HOY("hoy") {
        @Override
        public LocalDate desde(LocalDate hoy) {
            return hoy;
        }
    },
    SEMANA("semana") {
        @Override
        public LocalDate desde(LocalDate hoy) {
            return hoy.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        }
    },
    MES("mes") {
        @Override
        public LocalDate desde(LocalDate hoy) {
            return hoy.withDayOfMonth(1);
        }
    },
    TODAS("todas") {
        @Override
        public LocalDate desde(LocalDate hoy) {
            return LocalDate.of(1, 1, 1);
        }
    };

    private final String valor;

    Periodo(String valor) {
        this.valor = valor;
    }

    public String valor() {
        return valor;
    }

    /** Fecha de inicio (inclusive) del período respecto a "hoy" en hora de Argentina. */
    public abstract LocalDate desde(LocalDate hoy);

    /**
     * El período que corresponde al texto de la URL.
     *
     * @throws IllegalArgumentException si no es ninguno de los conocidos (Spring lo responde como 400)
     */
    public static Periodo desde(String valor) {
        return Arrays.stream(values())
                .filter(p -> p.valor.equals(valor))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Período desconocido: " + valor));
    }
}

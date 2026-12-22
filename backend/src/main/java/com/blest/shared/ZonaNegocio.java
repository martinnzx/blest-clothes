package com.blest.shared;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Zona horaria del negocio (Argentina). El Clock de la app corre en UTC: sin esta zona,
 * a partir de las 21:00 de Argentina "hoy" ya sería el día siguiente (RN-6).
 */
public final class ZonaNegocio {

    public static final ZoneId ZONA = ZoneId.of("America/Argentina/Buenos_Aires");

    private ZonaNegocio() {
    }

    public static LocalDate hoy(Clock clock) {
        return LocalDate.now(clock.withZone(ZONA));
    }
}

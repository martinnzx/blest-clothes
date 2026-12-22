package com.blest.ventas.controller;

import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

import com.blest.ventas.service.Periodo;

/**
 * Convierte ?periodo=semana en Periodo.SEMANA. Un valor desconocido termina en 400.
 */
@Component
public class PeriodoConverter implements Converter<String, Periodo> {

    @Override
    public Periodo convert(String valor) {
        return Periodo.desde(valor);
    }
}

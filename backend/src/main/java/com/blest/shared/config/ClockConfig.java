package com.blest.shared.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * El "reloj" de la app como bean. En vez de llamar a Instant.now() en todos lados, se pide la hora a este
 * Clock: en los tests se puede reemplazar por un reloj fijo y saber exactamente qué hora "es".
 */
@Configuration
public class ClockConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}

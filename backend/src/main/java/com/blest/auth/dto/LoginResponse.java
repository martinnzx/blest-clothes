package com.blest.auth.dto;

import java.time.Instant;

/**
 * La respuesta de un login correcto: la "pulsera" y el momento exacto en que vence.
 */
public record LoginResponse(String token, Instant expiraEn) {
}

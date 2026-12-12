package com.blest.auth.config;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import tools.jackson.databind.json.JsonMapper;

/**
 * Lo que responde el portero cuando alguien llega sin pulsera, o con una falsa o vencida:
 * un 401 con cuerpo en formato ProblemDetail (RFC 9457), igual que el resto de los errores de la API.
 */
@Component
public class ProblemDetailAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final JsonMapper jsonMapper;

    public ProblemDetailAuthenticationEntryPoint(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException authException) throws IOException {
        // Status y header estándar los ponemos a mano. El de Spring (BearerTokenAuthenticationEntryPoint)
        // copiaba en el header el motivo técnico ("Jwt expired at ..."), y no queremos contarlo.
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setHeader("WWW-Authenticate", "Bearer");

        // Mensaje genérico a propósito: no le contamos al de afuera POR QUÉ falló el token.
        Map<String, Object> problema = new LinkedHashMap<>();
        problema.put("type", "about:blank");
        problema.put("title", HttpStatus.UNAUTHORIZED.getReasonPhrase());
        problema.put("status", HttpStatus.UNAUTHORIZED.value());
        problema.put("detail", "Necesitás iniciar sesión para acceder.");
        problema.put("instance", request.getRequestURI());

        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        jsonMapper.writeValue(response.getOutputStream(), problema);
    }
}

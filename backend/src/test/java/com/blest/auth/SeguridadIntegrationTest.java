package com.blest.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.blest.TestcontainersConfiguration;

/**
 * Prueba las reglas del portero (SecurityConfig) con pedidos HTTP simulados por MockMvc.
 * Se completa en la T09 con los casos de token válido, inválido y vencido.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class SeguridadIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthEsPublico() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    @Test
    void elPanelSinTokenDa401ComoProblemDetail() throws Exception { // CA-8
        mockMvc.perform(get("/api/admin/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", org.hamcrest.Matchers.startsWith("Bearer")))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.instance").value("/api/admin/me"));
    }

    @Test
    void elPanelConTokenFalsoDa401() throws Exception { // CA-8
        mockMvc.perform(get("/api/admin/me").header("Authorization", "Bearer esto-no-es-un-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void lasRutasPublicasNoPidenToken() throws Exception { // CA-9
        // Todavía no hay endpoints públicos: 404 ("no existe") prueba que el portero lo dejó pasar.
        // Antes de la T05 esto daba 401.
        mockMvc.perform(get("/api/public/prendas"))
                .andExpect(status().isNotFound());
    }

    @Test
    void elLoginEsPublico() throws Exception {
        // El endpoint de login se crea en la T08: por ahora alcanza con que el portero no lo frene con 401.
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().is(org.hamcrest.Matchers.not(401)));
    }

    @Test
    void cualquierOtraRutaSeRechaza() throws Exception {
        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isUnauthorized());
    }
}

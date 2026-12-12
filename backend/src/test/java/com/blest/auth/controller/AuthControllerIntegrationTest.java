package com.blest.auth.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.blest.TestcontainersConfiguration;

/**
 * El login de punta a punta: pedido HTTP → controller → service → Postgres real → respuesta.
 * La admin admin@blest.local / admin-dev-123 la crea AdminInicialRunner al arrancar (valores de dev).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    private ResultActions login(String json) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void loginCorrectoDevuelveTokenYVencimiento() throws Exception { // CA-1
        login("""
                {"email": "admin@blest.local", "password": "admin-dev-123"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.expiraEn").isNotEmpty());
    }

    @Test
    void contrasenaIncorrectaDa401ConMensajeGenerico() throws Exception { // CA-2
        login("""
                {"email": "admin@blest.local", "password": "otra"}
                """)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Email o contraseña incorrectos"));
    }

    @Test
    void emailInexistenteDaExactamenteLaMismaRespuesta() throws Exception { // CA-2
        login("""
                {"email": "nadie@blest.com", "password": "otra"}
                """)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Email o contraseña incorrectos"));
    }

    @Test
    void emailConFormatoInvalidoDa400ConElCampo() throws Exception { // CA-3
        login("""
                {"email": "esto-no-es-un-email", "password": "algo"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.email").value("El email no tiene un formato válido"));
    }

    @Test
    void camposVaciosDan400ConCadaCampo() throws Exception { // CA-3
        login("""
                {"email": "", "password": ""}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.email").value("El email es obligatorio"))
                .andExpect(jsonPath("$.errores.password").value("La contraseña es obligatoria"));
    }

    @Test
    void jsonMalFormadoDa400() throws Exception {
        login("{esto no es json")
                .andExpect(status().isBadRequest());
    }
}

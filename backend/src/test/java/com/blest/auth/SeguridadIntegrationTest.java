package com.blest.auth;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;

import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.MockMvc;

import com.blest.TestcontainersConfiguration;

/**
 * Prueba las reglas del portero (SecurityConfig) con pedidos HTTP simulados por MockMvc:
 * qué pasa sin pulsera, con una válida, con una vencida y con una falsificada.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class SeguridadIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtEncoder jwtEncoder; // el mismo que usa el login: fabrica pulseras válidas

    /** Fabrica una pulsera firmada con la clave de la app, que vence cuando le digamos. */
    private String token(JwtEncoder encoder, String email, Instant vence) {
        var claims = JwtClaimsSet.builder()
                .subject(email)
                .issuedAt(vence.minus(Duration.ofHours(8)))
                .expiresAt(vence)
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    // ---- Sin pulsera ----

    @Test
    void healthEsPublico() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    @Test
    void elPanelSinTokenDa401ComoProblemDetail() throws Exception { // CA-8
        mockMvc.perform(get("/api/admin/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", startsWith("Bearer")))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.instance").value("/api/admin/me"));
    }

    @Test
    void lasRutasPublicasNoPidenToken() throws Exception { // CA-9
        // Todavía no hay endpoints públicos: 404 ("no existe") prueba que el portero lo dejó pasar.
        mockMvc.perform(get("/api/public/prendas"))
                .andExpect(status().isNotFound());
    }

    @Test
    void elLoginEsPublico() throws Exception {
        // Sin token y con datos vacíos: el portero lo deja pasar y es la validación la que responde 400.
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cualquierOtraRutaSeRechaza() throws Exception {
        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isUnauthorized());
    }

    // ---- Con pulsera ----

    @Test
    void elPanelConTokenValidoResponde200ConElEmail() throws Exception { // CA-8, camino feliz
        String valido = token(jwtEncoder, "admin@blest.local", Instant.now().plus(Duration.ofHours(1)));

        mockMvc.perform(get("/api/admin/me").header("Authorization", "Bearer " + valido))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@blest.local"));
    }

    @Test
    void elPanelConTokenVencidoDa401() throws Exception { // CA-5
        // Vencido hace 5 minutos (Spring tolera hasta 60 s de diferencia entre relojes)
        String vencido = token(jwtEncoder, "admin@blest.local", Instant.now().minus(Duration.ofMinutes(5)));

        mockMvc.perform(get("/api/admin/me").header("Authorization", "Bearer " + vencido))
                .andExpect(status().isUnauthorized())
                // Exactamente "Bearer": sin error_description que cuente que la pulsera venció
                .andExpect(header().string("WWW-Authenticate", "Bearer"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void elPanelConTokenFirmadoConOtraClaveDa401() throws Exception { // CA-8: una pulsera "trucha"
        var otraClave = new SecretKeySpec(
                "una-clave-distinta-de-la-de-la-app-1234567".getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        JwtEncoder falsificador = NimbusJwtEncoder.withSecretKey(otraClave).algorithm(MacAlgorithm.HS256).build();
        String trucho = token(falsificador, "admin@blest.local", Instant.now().plus(Duration.ofHours(1)));

        mockMvc.perform(get("/api/admin/me").header("Authorization", "Bearer " + trucho))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void elPanelConAlgoQueNiSiquieraEsUnJwtDa401() throws Exception { // CA-8
        mockMvc.perform(get("/api/admin/me").header("Authorization", "Bearer esto-no-es-un-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }
}

package com.blest.catalogo.controller;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

import com.blest.TestcontainersConfiguration;

/**
 * Un archivo más pesado que el límite de subida → 413 con el mensaje en castellano (CA-18).
 *
 * MockMvc no sirve acá: el límite lo aplica el servidor (Tomcat) al leer el multipart, y MockMvc no
 * pasa por él. Por eso este test levanta el servidor de verdad en un puerto al azar (RANDOM_PORT) y le
 * manda un pedido HTTP real. El límite se baja a 50 KB para no tener que mandar 10 MB.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.servlet.multipart.max-file-size=50KB",
        "spring.servlet.multipart.max-request-size=60KB" })
@Import(TestcontainersConfiguration.class)
class FotoTamanioMaximoIntegrationTest {

    @LocalServerPort
    private int puerto;

    @Autowired
    private JwtEncoder jwtEncoder;

    /** Una pulsera válida, firmada con la clave de la app (igual que en SeguridadIntegrationTest). */
    private String token() {
        Instant ahora = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject("admin@blest.local")
                .issuedAt(ahora)
                .expiresAt(ahora.plus(Duration.ofMinutes(5)))
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    @Test
    void unArchivoMasPesadoQueElLimiteDa413() {
        var partes = new LinkedMultiValueMap<String, Object>();
        partes.add("archivo", new ByteArrayResource(new byte[100 * 1024]) { // 100 KB > 50 KB
            @Override
            public String getFilename() {
                return "foto.jpg";
            }
        });

        var respuesta = RestClient.create("http://localhost:" + puerto)
                .post()
                .uri("/api/admin/prendas/1/fotos") // el límite salta antes de buscar la prenda
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token())
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(partes)
                .exchange((pedido, r) -> new Object[] { r.getStatusCode().value(), r.bodyTo(String.class) });

        assertThat(respuesta[0]).isEqualTo(413);
        assertThat((String) respuesta[1]).contains("El archivo es demasiado pesado.");
    }
}

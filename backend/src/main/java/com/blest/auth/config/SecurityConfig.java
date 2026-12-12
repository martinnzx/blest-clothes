package com.blest.auth.config;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Las reglas del "portero": quién pasa, quién no, y con qué herramientas se revisan las pulseras (JWT).
 */
@Configuration
public class SecurityConfig {

    /**
     * La cadena de filtros por la que pasa CADA pedido antes de llegar a un controller.
     */
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
            ProblemDetailAuthenticationEntryPoint entryPoint) throws Exception {
        http
                // CSRF es un ataque que abusa de las cookies. Nosotros no usamos cookies:
                // el token viaja en el header Authorization, así que CSRF no aplica.
                .csrf(csrf -> csrf.disable())

                // "Sin estado": el servidor no guarda sesiones. Cada pedido trae su pulsera.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Las reglas de las puertas. Se leen de arriba hacia abajo y gana la primera que coincide.
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll() // para entrar hay que poder llegar al login
                        .requestMatchers("/api/public/**").permitAll()                   // el catálogo de las clientas (CA-9)
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers("/error").permitAll() // la página interna de error de Spring (ej. para responder un 404)
                        .requestMatchers("/api/admin/**").authenticated()                // el panel: solo con pulsera válida (CA-8)
                        .anyRequest().denyAll())                                         // cualquier otra cosa: no pasa

                // Activa el filtro que lee "Authorization: Bearer <token>" y lo valida con el JwtDecoder de abajo.
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(Customizer.withDefaults())
                        .authenticationEntryPoint(entryPoint)) // token inválido o vencido → 401 prolijo

                // Sin ningún token → el mismo 401 prolijo.
                .exceptionHandling(ex -> ex.authenticationEntryPoint(entryPoint));

        return http.build();
    }

    /** La "picadora" de contraseñas. BCrypt agrega sal y es lento a propósito. */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Fabrica pulseras: firma los tokens con la clave secreta (HS256). Lo usa el login (T07). */
    @Bean
    JwtEncoder jwtEncoder(JwtProperties props) {
        return NimbusJwtEncoder.withSecretKey(claveSecreta(props))
                .algorithm(MacAlgorithm.HS256)
                .build();
    }

    /** Revisa pulseras: comprueba la firma y que no estén vencidas. Lo usa el filtro de arriba. */
    @Bean
    JwtDecoder jwtDecoder(JwtProperties props) {
        return NimbusJwtDecoder.withSecretKey(claveSecreta(props))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    /** Convierte el texto de JWT_SECRET en una clave criptográfica para HMAC-SHA256. */
    private static SecretKey claveSecreta(JwtProperties props) {
        return new SecretKeySpec(props.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }
}

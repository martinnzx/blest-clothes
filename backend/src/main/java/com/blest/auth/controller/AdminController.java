package com.blest.auth.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.blest.auth.dto.AdminResponse;

/**
 * El endpoint protegido más chico posible. Si el pedido llega acá, el portero ya validó la pulsera.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    /**
     * GET /api/admin/me → quién soy según mi pulsera.
     * El frontend lo usa para mostrar "Hola, {email}" y confirmar que la sesión sigue siendo válida.
     *
     * @param jwt la pulsera ya validada, que Spring Security nos pasa ya abierta
     */
    @GetMapping("/me")
    public AdminResponse me(@AuthenticationPrincipal Jwt jwt) {
        return new AdminResponse(jwt.getSubject()); // "sub" = el email que pusimos al fabricarla (T07)
    }
}

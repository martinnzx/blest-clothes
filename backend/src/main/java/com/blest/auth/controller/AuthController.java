package com.blest.auth.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.blest.auth.dto.LoginRequest;
import com.blest.auth.dto.LoginResponse;
import com.blest.auth.service.AuthService;

/**
 * La puerta de entrada al login. Es pública (ver SecurityConfig): para conseguir la pulsera
 * no se puede pedir la pulsera.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * POST /api/auth/login con {"email": "...", "password": "..."}.
     * 200 con el token · 400 si faltan datos o el email es inválido · 401 si las credenciales no coinciden.
     */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) { // @Valid activa las validaciones del record
        return authService.login(request);
    }
}

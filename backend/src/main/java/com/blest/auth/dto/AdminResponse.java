package com.blest.auth.dto;

/**
 * Los datos de la admin logueada que ve el frontend. Solo el email: nunca el hash ni el id interno.
 */
public record AdminResponse(String email) {
}

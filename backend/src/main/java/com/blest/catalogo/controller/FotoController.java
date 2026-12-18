package com.blest.catalogo.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.dto.OrdenFotosRequest;
import com.blest.catalogo.service.FotoService;

/**
 * Las fotos de una prenda en el panel (HU-002.6). Para VERLAS no hace falta login: se sirven en
 * /api/public/fotos/** (FotosWebConfig).
 * Errores: 400 si el archivo no es una imagen JPEG o PNG o está vacío · 404 si la prenda o la foto no
 * existe · 409 si ya tiene 8 fotos, si es la última de una prenda activa o si la lista quedó vieja ·
 * 413 si el archivo pesa más que el límite de subida.
 */
@RestController
@RequestMapping("/api/admin/prendas/{prendaId}/fotos")
public class FotoController {

    private final FotoService service;

    public FotoController(FotoService service) {
        this.service = service;
    }

    /** POST multipart con el campo "archivo" → 201 con la foto y sus URLs (CA-17, CA-22). */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FotoResponse subir(@PathVariable Long prendaId, @RequestParam("archivo") MultipartFile archivo) {
        return service.subir(prendaId, archivo);
    }

    /** PUT /orden {"ids": [...]} → 200 con las fotos en el orden nuevo (CA-20). */
    @PutMapping("/orden")
    public List<FotoResponse> reordenar(@PathVariable Long prendaId, @Valid @RequestBody OrdenFotosRequest request) {
        return service.reordenar(prendaId, request);
    }

    /** DELETE /{fotoId} → 204; el archivo se borra después de confirmar (CA-21). */
    @DeleteMapping("/{fotoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long prendaId, @PathVariable Long fotoId) {
        service.borrar(prendaId, fotoId);
    }
}

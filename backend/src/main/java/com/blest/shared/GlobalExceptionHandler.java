package com.blest.shared;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.blest.auth.service.CredencialesInvalidasException;

/**
 * Un solo lugar que convierte las excepciones en respuestas HTTP con formato ProblemDetail (RFC 9457).
 * Extiende ResponseEntityExceptionHandler, que ya maneja los errores típicos de Spring MVC
 * (JSON mal formado, método no permitido, etc.) con ese mismo formato.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /** Login fallido → 401 con el mensaje genérico (CA-2). */
    @ExceptionHandler(CredencialesInvalidasException.class)
    ProblemDetail credencialesInvalidas(CredencialesInvalidasException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    /**
     * Validación fallida (@Valid) → 400, sumando qué campo falló y por qué, para que el frontend
     * pueda marcar cada campo (CA-3). Ejemplo: "errores": {"email": "El email no tiene un formato válido"}.
     */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errores = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> errores.putIfAbsent(error.getField(), error.getDefaultMessage()));

        ProblemDetail problema = ex.getBody();
        problema.setDetail("Hay datos inválidos en el formulario.");
        problema.setProperty("errores", errores);
        return handleExceptionInternal(ex, problema, headers, status, request);
    }

    /** Lo que se mandó no sirve (ej. un archivo que no es una imagen) → 400, con el mensaje del service. */
    @ExceptionHandler(DatosInvalidosException.class)
    ProblemDetail datosInvalidos(DatosInvalidosException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /** Lo pedido no existe → 404, con el mensaje del service. */
    @ExceptionHandler(RecursoNoEncontradoException.class)
    ProblemDetail recursoNoEncontrado(RecursoNoEncontradoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    /** La acción choca con los datos (nombre repetido, en uso...) → 409, con el mensaje del service. */
    @ExceptionHandler(ConflictoException.class)
    ProblemDetail conflicto(ConflictoException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * La base rechazó el cambio (un índice único, una clave foránea, un CHECK) → 409 genérico (RN-8).
     * Pasa cuando el service no lo vio venir, por ejemplo dos pedidos al mismo tiempo.
     * El mensaje de la base NO se manda: muestra nombres de tablas y valores. Se loguea para poder investigar.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail integridadDeDatos(DataIntegrityViolationException ex) {
        log.warn("La base rechazó un cambio: {}", ex.getMostSpecificCause().getMessage());
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "No se pudo guardar porque choca con otros datos. Revisá que no esté repetido o en uso.");
    }

    /**
     * Archivo más pesado que el límite de subida → 413. Spring ya lo responde como ProblemDetail;
     * acá solo se cambia el mensaje, que viene en inglés.
     */
    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail problema = ex.getBody();
        problema.setDetail("El archivo es demasiado pesado.");
        return handleExceptionInternal(ex, problema, headers, status, request);
    }
}

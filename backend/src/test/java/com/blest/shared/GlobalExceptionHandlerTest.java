package com.blest.shared;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Cada handler nuevo de GlobalExceptionHandler (spec 002, RN-8).
 * MockMvc "standalone": solo la capa web, con un controller de prueba que tira cada excepción.
 * No levanta Spring ni la base, así que corre en milisegundos.
 */
class GlobalExceptionHandlerTest {

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new ControllerDePrueba())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void datosInvalidosDa400ConElMensaje() throws Exception {
        mvc.perform(get("/datos-invalidos"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("El archivo no es una imagen JPEG o PNG."));
    }

    @Test
    void recursoNoEncontradoDa404ConElMensaje() throws Exception {
        mvc.perform(get("/no-encontrado"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("No existe la prenda"));
    }

    @Test
    void conflictoDa409ConElMensaje() throws Exception {
        mvc.perform(get("/conflicto"))
                .andExpect(status().isConflict())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Ya existe una categoría llamada Tops"));
    }

    @Test
    void unRechazoDeLaBaseDa409GenericoSinElMensajeDeLaBase() throws Exception {
        mvc.perform(get("/integridad"))
                .andExpect(status().isConflict())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(
                        "No se pudo guardar porque choca con otros datos. Revisá que no esté repetido o en uso."));
    }

    @Test
    void unArchivoDemasiadoPesadoDa413() throws Exception {
        mvc.perform(get("/archivo-pesado"))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("El archivo es demasiado pesado."));
    }

    @RestController
    static class ControllerDePrueba {

        @GetMapping("/datos-invalidos")
        void datosInvalidos() {
            throw new DatosInvalidosException("El archivo no es una imagen JPEG o PNG.");
        }

        @GetMapping("/no-encontrado")
        void noEncontrado() {
            throw new RecursoNoEncontradoException("No existe la prenda");
        }

        @GetMapping("/conflicto")
        void conflicto() {
            throw new ConflictoException("Ya existe una categoría llamada Tops");
        }

        @GetMapping("/integridad")
        void integridad() {
            throw new DataIntegrityViolationException(
                    "duplicate key value violates unique constraint \"ux_categoria_nombre\"");
        }

        @GetMapping("/archivo-pesado")
        void archivoPesado() {
            throw new MaxUploadSizeExceededException(10 * 1024 * 1024);
        }
    }
}

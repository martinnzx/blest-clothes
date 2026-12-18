package com.blest.catalogo.service;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Color;
import com.blest.catalogo.dto.ColorRequest;
import com.blest.catalogo.dto.ColorResponse;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las reglas de los colores (HU-002.3): las mismas que los talles (nombre único sin importar
 * mayúsculas y no se borra si está en uso), con una muestra en vez de un orden.
 */
@Service
public class ColorService {

    static final String NOMBRE_REPETIDO = "Ya existe un color con ese nombre";

    private final ColorRepository repository;

    public ColorService(ColorRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ColorResponse> listar() {
        return repository.listarConCantidadDeVariantes().stream()
                .map(c -> new ColorResponse(c.getId(), c.getNombre(), c.getHex(), c.getCantidadVariantes()))
                .toList();
    }

    @Transactional
    public ColorResponse crear(ColorRequest request) {
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        Color color = repository.save(new Color(nombre, normalizarHex(request.hex())));
        return new ColorResponse(color.getId(), color.getNombre(), color.getHex(), 0);
    }

    /** Cambia el nombre y la muestra juntos: el formulario de edición manda los dos (CA-7). */
    @Transactional
    public ColorResponse editar(Long id, ColorRequest request) {
        Color color = buscar(id);
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        color.editar(nombre, normalizarHex(request.hex()));
        return new ColorResponse(color.getId(), color.getNombre(), color.getHex(), repository.contarVariantes(id));
    }

    @Transactional
    public void borrar(Long id) {
        Color color = buscar(id);
        long variantes = repository.contarVariantes(id);
        if (variantes > 0) {
            throw new ConflictoException("No se puede borrar: está en " + variantes
                    + (variantes == 1 ? " variante" : " variantes"));
        }
        repository.delete(color);
    }

    /** Siempre en mayúsculas, así #ff0000 y #FF0000 quedan guardados igual. */
    private static String normalizarHex(String hex) {
        return hex.toUpperCase(Locale.ROOT);
    }

    private Color buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el color"));
    }
}

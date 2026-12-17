package com.blest.catalogo.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.dto.CategoriaRequest;
import com.blest.catalogo.dto.CategoriaResponse;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las reglas de las categorías (HU-002.1): nombres únicos sin importar mayúsculas (RN-3)
 * y no se borra una categoría que tiene prendas (RN-6).
 *
 * Los chequeos de acá dan el mensaje lindo; si dos pedidos llegan al mismo tiempo y los dos pasan,
 * la base los frena igual (índice único y clave foránea) y GlobalExceptionHandler responde 409.
 */
@Service
public class CategoriaService {

    static final String NOMBRE_REPETIDO = "Ya existe una categoría con ese nombre";

    private final CategoriaRepository repository;

    public CategoriaService(CategoriaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar() {
        return repository.listarConCantidadDePrendas().stream()
                .map(c -> new CategoriaResponse(c.getId(), c.getNombre(), c.getCantidadPrendas()))
                .toList();
    }

    @Transactional
    public CategoriaResponse crear(CategoriaRequest request) {
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        Categoria categoria = repository.save(new Categoria(nombre));
        return new CategoriaResponse(categoria.getId(), categoria.getNombre(), 0); // recién creada: sin prendas
    }

    @Transactional
    public CategoriaResponse renombrar(Long id, CategoriaRequest request) {
        Categoria categoria = buscar(id);
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        categoria.renombrar(nombre); // sin save(): la entidad está "vigilada" y el cambio se guarda al commit
        return new CategoriaResponse(categoria.getId(), categoria.getNombre(), repository.contarPrendas(id));
    }

    @Transactional
    public void borrar(Long id) {
        Categoria categoria = buscar(id);
        long prendas = repository.contarPrendas(id);
        if (prendas > 0) {
            throw new ConflictoException("No se puede borrar: tiene " + prendas
                    + (prendas == 1 ? " prenda" : " prendas"));
        }
        repository.delete(categoria);
    }

    private Categoria buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la categoría"));
    }
}

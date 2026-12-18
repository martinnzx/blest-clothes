package com.blest.catalogo.service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.dto.OrdenTallesRequest;
import com.blest.catalogo.dto.TalleRequest;
import com.blest.catalogo.dto.TalleResponse;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las reglas de los talles (HU-002.2): las mismas que las categorías (nombre único sin importar
 * mayúsculas y no se borra si está en uso), más el orden en que se muestran.
 */
@Service
public class TalleService {

    static final String NOMBRE_REPETIDO = "Ya existe un talle con ese nombre";
    static final String LISTA_DESACTUALIZADA = "La lista de talles cambió. Recargá la pantalla y probá de nuevo.";

    private final TalleRepository repository;

    public TalleService(TalleRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<TalleResponse> listar() {
        return repository.listarConCantidadDeVariantes().stream()
                .map(t -> new TalleResponse(t.getId(), t.getNombre(), t.getOrden(), t.getCantidadVariantes()))
                .toList();
    }

    /** Un talle nuevo va al final de la lista; después se puede mover. */
    @Transactional
    public TalleResponse crear(TalleRequest request) {
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        Talle talle = repository.save(new Talle(nombre, repository.maxOrden() + 1));
        return new TalleResponse(talle.getId(), talle.getNombre(), talle.getOrden(), 0);
    }

    @Transactional
    public TalleResponse renombrar(Long id, TalleRequest request) {
        Talle talle = buscar(id);
        String nombre = request.nombre().trim();
        if (repository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ConflictoException(NOMBRE_REPETIDO);
        }
        talle.renombrar(nombre);
        return new TalleResponse(talle.getId(), talle.getNombre(), talle.getOrden(), repository.contarVariantes(id));
    }

    /**
     * Reordena todos los talles de una vez: el primero de la lista queda con orden 1, el segundo con 2...
     * La lista tiene que traer todos los talles, una vez cada uno. Si no, es que la pantalla quedó vieja
     * (alguien creó o borró un talle mientras tanto) y se responde 409 en vez de dejar un orden a medias.
     * Todo pasa en una transacción: o se guardan todos los cambios o ninguno.
     */
    @Transactional
    public List<TalleResponse> reordenar(OrdenTallesRequest request) {
        List<Long> ids = request.ids();
        Map<Long, Talle> talles = repository.findAllByOrderByOrdenAsc().stream()
                .collect(Collectors.toMap(Talle::getId, Function.identity()));

        boolean sinRepetidos = new HashSet<>(ids).size() == ids.size();
        if (!sinRepetidos || ids.size() != talles.size() || !talles.keySet().containsAll(ids)) {
            throw new ConflictoException(LISTA_DESACTUALIZADA);
        }

        for (int i = 0; i < ids.size(); i++) {
            talles.get(ids.get(i)).cambiarOrden(i + 1); // se guarda solo al commit, como al renombrar
        }
        repository.flush(); // manda los UPDATE antes de releer la lista con sus cantidades
        return listar();
    }

    @Transactional
    public void borrar(Long id) {
        Talle talle = buscar(id);
        long variantes = repository.contarVariantes(id);
        if (variantes > 0) {
            throw new ConflictoException("No se puede borrar: está en " + variantes
                    + (variantes == 1 ? " variante" : " variantes"));
        }
        repository.delete(talle);
    }

    private Talle buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el talle"));
    }
}

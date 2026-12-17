package com.blest.catalogo.service;

import java.time.Clock;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.dto.VarianteResponse;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las prendas (HU-002.4): alta, detalle y edición de sus datos. Variantes, fotos, activar y el listado
 * se suman en las tareas siguientes.
 *
 * Los DTOs se arman ACÁ, adentro de la transacción: las relaciones son LAZY y open-in-view está apagado,
 * así que si el controller tocara prenda.getCategoria() ya fuera de la transacción, saltaría
 * LazyInitializationException.
 */
@Service
public class PrendaService {

    static final String CATEGORIA_INEXISTENTE = "La categoría elegida ya no existe. Recargá la pantalla y elegí otra.";

    /** Cómo se muestran las variantes: S, M, L... (orden del talle) y dentro de cada talle, por color. */
    private static final Comparator<Variante> ORDEN_VARIANTES = Comparator
            .comparingInt((Variante v) -> v.getTalle().getOrden())
            .thenComparing(v -> v.getColor().getNombre(), String.CASE_INSENSITIVE_ORDER);

    private final PrendaRepository prendaRepository;
    private final CategoriaRepository categoriaRepository;
    private final Clock clock;

    public PrendaService(PrendaRepository prendaRepository, CategoriaRepository categoriaRepository, Clock clock) {
        this.prendaRepository = prendaRepository;
        this.categoriaRepository = categoriaRepository;
        this.clock = clock;
    }

    /** Una prenda nueva nace inactiva (RN-5) y con las dos fechas en "ahora" (CA-9). */
    @Transactional
    public PrendaDetalleResponse crear(PrendaRequest request) {
        Prenda prenda = new Prenda(nombre(request), descripcion(request), request.precio().intValueExact(),
                categoria(request), clock.instant());
        return aDetalle(prendaRepository.save(prenda));
    }

    @Transactional(readOnly = true)
    public PrendaDetalleResponse detalle(Long id) {
        return aDetalle(buscarDetalle(id));
    }

    /** Cambia los datos y actualiza la fecha de modificación (CA-11). */
    @Transactional
    public PrendaDetalleResponse editar(Long id, PrendaRequest request) {
        Prenda prenda = buscarDetalle(id);
        prenda.editar(nombre(request), descripcion(request), request.precio().intValueExact(),
                categoria(request), clock.instant());
        return aDetalle(prenda);
    }

    // ---- Ayudantes ----

    private Prenda buscarDetalle(Long id) {
        return prendaRepository.findDetalleById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la prenda"));
    }

    /**
     * La categoría sale de un selector con las que existen. Si no está, es que se borró mientras tanto:
     * es un conflicto con el estado actual (409), no un pedido mal armado.
     */
    private Categoria categoria(PrendaRequest request) {
        return categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new ConflictoException(CATEGORIA_INEXISTENTE));
    }

    private static String nombre(PrendaRequest request) {
        return request.nombre().trim();
    }

    /** Opcional: si viene vacía o solo con espacios, se guarda como "sin descripción" (null). */
    private static String descripcion(PrendaRequest request) {
        if (request.descripcion() == null || request.descripcion().isBlank()) {
            return null;
        }
        return request.descripcion().trim();
    }

    private static PrendaDetalleResponse aDetalle(Prenda prenda) {
        List<VarianteResponse> variantes = prenda.getVariantes().stream()
                .sorted(ORDEN_VARIANTES)
                .map(v -> new VarianteResponse(v.getId(),
                        new VarianteResponse.TalleRef(v.getTalle().getId(), v.getTalle().getNombre()),
                        new VarianteResponse.ColorRef(v.getColor().getId(), v.getColor().getNombre(),
                                v.getColor().getHex()),
                        v.getStock()))
                .toList();
        List<FotoResponse> fotos = prenda.getFotos().stream() // ya vienen ordenadas (@OrderBy)
                .map(f -> new FotoResponse(f.getId(), f.getClave(), f.getOrden()))
                .toList();

        return new PrendaDetalleResponse(prenda.getId(), prenda.getNombre(), prenda.getDescripcion(),
                prenda.getPrecio(),
                new PrendaDetalleResponse.CategoriaRef(prenda.getCategoria().getId(), prenda.getCategoria().getNombre()),
                prenda.isActiva(), prenda.getCreadoEn(), prenda.getActualizadoEn(), variantes, fotos);
    }
}

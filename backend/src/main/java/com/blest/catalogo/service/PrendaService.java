package com.blest.catalogo.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.ActivaRequest;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.dto.PrendaDetalleResponse;
import com.blest.catalogo.dto.PrendaRequest;
import com.blest.catalogo.dto.StockRequest;
import com.blest.catalogo.dto.VarianteRequest;
import com.blest.catalogo.dto.VarianteResponse;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DespuesDeTransaccion;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las prendas: alta, detalle y edición de sus datos (HU-002.4), sus variantes (HU-002.5), activar y
 * desactivar (HU-002.7) y borrar (HU-002.8).
 * Las fotos tienen su propio service (FotoService).
 *
 * Los DTOs se arman ACÁ, adentro de la transacción: las relaciones son LAZY y open-in-view está apagado,
 * así que si el controller tocara prenda.getCategoria() ya fuera de la transacción, saltaría
 * LazyInitializationException.
 */
@Service
public class PrendaService {

    static final String CATEGORIA_INEXISTENTE = "La categoría elegida ya no existe. Recargá la pantalla y elegí otra.";
    static final String TALLE_INEXISTENTE = "El talle elegido ya no existe. Recargá la pantalla y elegí otro.";
    static final String COLOR_INEXISTENTE = "El color elegido ya no existe. Recargá la pantalla y elegí otro.";
    static final String COMBINACION_REPETIDA = "Esa combinación de talle y color ya existe";
    static final String ULTIMA_VARIANTE = "Es la última variante de una prenda activa. Desactivá la prenda primero.";
    static final String STOCK_CAMBIADO = "El stock cambió mientras tanto: ahora es %d. Revisalo y, si hace falta, corregilo de nuevo.";
    static final String BORRAR_ACTIVA = "Desactivala antes de borrarla";
    static final String BORRAR_VENDIDA = "Esta prenda tiene ventas, así que no se puede borrar. Dejala inactiva.";
    static final String QUITAR_VARIANTE_VENDIDA = "Esta variante tiene ventas, así que no se puede quitar. Dejá su stock en 0.";

    /** Cómo se muestran las variantes: S, M, L... (orden del talle) y dentro de cada talle, por color. */
    private static final Comparator<Variante> ORDEN_VARIANTES = Comparator
            .comparingInt((Variante v) -> v.getTalle().getOrden())
            .thenComparing(v -> v.getColor().getNombre(), String.CASE_INSENSITIVE_ORDER);

    private final PrendaRepository prendaRepository;
    private final CategoriaRepository categoriaRepository;
    private final TalleRepository talleRepository;
    private final ColorRepository colorRepository;
    private final FotoService fotoService;
    private final VariantesVendidas variantesVendidas;
    private final DespuesDeTransaccion despues;
    private final Clock clock;

    public PrendaService(PrendaRepository prendaRepository, CategoriaRepository categoriaRepository,
            TalleRepository talleRepository, ColorRepository colorRepository, FotoService fotoService,
            VariantesVendidas variantesVendidas, DespuesDeTransaccion despues, Clock clock) {
        this.prendaRepository = prendaRepository;
        this.categoriaRepository = categoriaRepository;
        this.talleRepository = talleRepository;
        this.colorRepository = colorRepository;
        this.fotoService = fotoService;
        this.variantesVendidas = variantesVendidas;
        this.despues = despues;
        this.clock = clock;
    }

    // ---- Datos de la prenda (HU-002.4) ----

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
        Prenda prenda = buscarParaModificar(id);
        prenda.editar(nombre(request), descripcion(request), request.precio().intValueExact(),
                categoria(request), clock.instant());
        return aDetalle(prenda);
    }

    // ---- Activar, desactivar y borrar (HU-002.7 y HU-002.8) ----

    /**
     * Activa o desactiva la prenda. Para activarla necesita al menos 1 foto y 1 variante (RN-5); si le
     * falta algo, el 409 dice qué (CA-24). Desactivarla conserva todo (CA-26).
     */
    @Transactional
    public PrendaDetalleResponse cambiarActiva(Long id, ActivaRequest request) {
        Prenda prenda = buscarParaModificar(id);
        boolean activa = request.activa();
        if (activa) {
            List<String> faltan = new ArrayList<>();
            if (prenda.getFotos().isEmpty()) {
                faltan.add("al menos 1 foto");
            }
            if (prenda.getVariantes().isEmpty()) {
                faltan.add("al menos 1 variante");
            }
            if (!faltan.isEmpty()) {
                throw new ConflictoException("Para activarla le falta " + String.join(" y ", faltan) + ".");
            }
        }
        if (prenda.isActiva() != activa) { // activar una prenda ya activa no la cuenta como modificada
            prenda.cambiarActiva(activa, clock.instant());
        }
        return aDetalle(prenda);
    }

    /**
     * Borrado físico (CA-27): la prenda, sus variantes y sus fotos se van de la base (cascade), y los
     * archivos de las fotos se borran recién después del commit. Solo se borran las inactivas: así un
     * toque accidental no borra algo que está a la venta.
     */
    @Transactional
    public void borrar(Long id) {
        Prenda prenda = buscarParaModificar(id);
        if (variantesVendidas.seVendioAlguna(id)) {
            throw new ConflictoException(BORRAR_VENDIDA);
        }
        if (prenda.isActiva()) {
            throw new ConflictoException(BORRAR_ACTIVA);
        }
        List<String> claves = prenda.getFotos().stream().map(FotoPrenda::getClave).toList();
        prendaRepository.delete(prenda);
        despues.alConfirmar(() -> claves.forEach(fotoService::borrarArchivos));
    }

    // ---- Variantes (HU-002.5) ----

    /** Agrega una variante (CA-12). La combinación talle + color no se repite en la prenda (RN-4, CA-13). */
    @Transactional
    public VarianteResponse agregarVariante(Long prendaId, VarianteRequest request) {
        Prenda prenda = buscarParaModificar(prendaId);
        Talle talle = talleRepository.findById(request.talleId())
                .orElseThrow(() -> new ConflictoException(TALLE_INEXISTENTE));
        Color color = colorRepository.findById(request.colorId())
                .orElseThrow(() -> new ConflictoException(COLOR_INEXISTENTE));

        boolean repetida = prenda.getVariantes().stream()
                .anyMatch(v -> Objects.equals(v.getTalle().getId(), talle.getId())
                        && Objects.equals(v.getColor().getId(), color.getId()));
        if (repetida) {
            throw new ConflictoException(COMBINACION_REPETIDA);
        }

        Variante variante = new Variante(talle, color, entero(request.stock()));
        prenda.agregarVariante(variante);
        prenda.registrarCambio(clock.instant());
        prendaRepository.flush(); // manda el INSERT ahora, para devolver la variante con su id
        return aVariante(variante);
    }

    /**
     * Cambia el stock de una variante (CA-14). El stock nuevo pisa al actual, así que solo vale si la dueña
     * vio el actual: si cambió mientras tanto (una venta, otra pestaña), 409 y tiene que volver a mirarlo.
     */
    @Transactional
    public VarianteResponse cambiarStock(Long prendaId, Long varianteId, StockRequest request) {
        Prenda prenda = buscarParaModificar(prendaId);
        Variante variante = buscarVariante(prenda, varianteId);
        if (request.stockAnterior().compareTo(BigDecimal.valueOf(variante.getStock())) != 0) {
            throw new ConflictoException(STOCK_CAMBIADO.formatted(variante.getStock()));
        }
        variante.cambiarStock(entero(request.stock()));
        prenda.registrarCambio(clock.instant());
        return aVariante(variante);
    }

    /**
     * Quita una variante (CA-16): sacarla de la prenda alcanza para que se borre (orphanRemoval).
     * Una prenda activa necesita al menos 1 variante, así que la última no se puede quitar (CA-25).
     */
    @Transactional
    public void quitarVariante(Long prendaId, Long varianteId) {
        Prenda prenda = buscarParaModificar(prendaId);
        Variante variante = buscarVariante(prenda, varianteId);
        if (variantesVendidas.seVendio(varianteId)) {
            throw new ConflictoException(QUITAR_VARIANTE_VENDIDA);
        }
        if (prenda.isActiva() && prenda.getVariantes().size() == 1) {
            throw new ConflictoException(ULTIMA_VARIANTE);
        }
        prenda.quitarVariante(variante);
        prenda.registrarCambio(clock.instant());
    }

    // ---- Ayudantes ----

    /**
     * Para modificar: primero bloquea la prenda (ver PrendaRepository.bloquear), así dos pedidos a la vez
     * sobre la misma prenda no se pisan las reglas. Después la trae con todo.
     */
    private Prenda buscarParaModificar(Long id) {
        prendaRepository.bloquear(id);
        return buscarDetalle(id);
    }

    private Prenda buscarDetalle(Long id) {
        return prendaRepository.findDetalleById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la prenda"));
    }

    /** Ruta anidada: la variante tiene que ser de ESTA prenda, si no es un 404 (aunque exista en otra). */
    private static Variante buscarVariante(Prenda prenda, Long varianteId) {
        return prenda.getVariantes().stream()
                .filter(v -> v.getId().equals(varianteId))
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la variante"));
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

    /** Ya validado como entero de hasta 9 dígitos (@Digits), así que entra en un int. */
    private static int entero(BigDecimal numero) {
        return numero.intValueExact();
    }

    static VarianteResponse aVariante(Variante v) {
        return new VarianteResponse(v.getId(),
                new VarianteResponse.TalleRef(v.getTalle().getId(), v.getTalle().getNombre()),
                new VarianteResponse.ColorRef(v.getColor().getId(), v.getColor().getNombre(), v.getColor().getHex()),
                v.getStock());
    }

    private static PrendaDetalleResponse aDetalle(Prenda prenda) {
        List<VarianteResponse> variantes = prenda.getVariantes().stream()
                .sorted(ORDEN_VARIANTES)
                .map(PrendaService::aVariante)
                .toList();
        List<FotoResponse> fotos = prenda.getFotos().stream()
                .sorted(Comparator.comparingInt(FotoPrenda::getOrden)) // por si se reordenaron en esta transacción
                .map(FotoResponse::de)
                .toList();

        return new PrendaDetalleResponse(prenda.getId(), prenda.getNombre(), prenda.getDescripcion(),
                prenda.getPrecio(),
                new PrendaDetalleResponse.CategoriaRef(prenda.getCategoria().getId(), prenda.getCategoria().getNombre()),
                prenda.isActiva(), prenda.getCreadoEn(), prenda.getActualizadoEn(), variantes, fotos);
    }
}

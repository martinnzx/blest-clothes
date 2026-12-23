package com.blest.catalogo.publico;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.foto.FotoUrls;
import com.blest.catalogo.repository.CategoriaRepository;
import com.blest.catalogo.repository.ColorRepository;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.PrendaRepository.PortadaDePrenda;
import com.blest.catalogo.repository.PrendaRepository.StockDePrenda;
import com.blest.catalogo.repository.TalleRepository;
import com.blest.shared.PaginaResponse;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * El catálogo que ven las clientas (feature 003). Es solo lectura y nunca devuelve el número de stock:
 * lo traduce a "hay o no hay" y "quedan pocas" (RN-2, RN-4).
 */
@Service
public class CatalogoService {

    /** Con este stock o menos (y más de 0), la variante muestra "Última unidad" o "Últimas unidades" (RN-4). */
    public static final int POCAS_UNIDADES = 2;

    /** El mismo orden que el admin: por el orden del talle y después por el nombre del color. */
    private static final Comparator<Variante> ORDEN_VARIANTES = Comparator
            .comparingInt((Variante v) -> v.getTalle().getOrden())
            .thenComparing(v -> v.getColor().getNombre(), String.CASE_INSENSITIVE_ORDER);

    /** Fijo (RN-7): un endpoint sin login no deja pedir páginas más grandes. */
    public static final int TAMANIO_PAGINA = 12;

    /** Cuántas prendas lleva "Recién llegadas" en el inicio (CA-11 del rediseño visual). */
    static final int RECIEN_LLEGADAS = 5;

    private final PrendaRepository prendaRepository;
    private final CategoriaRepository categoriaRepository;
    private final TalleRepository talleRepository;
    private final ColorRepository colorRepository;

    public CatalogoService(PrendaRepository prendaRepository, CategoriaRepository categoriaRepository,
            TalleRepository talleRepository, ColorRepository colorRepository) {
        this.prendaRepository = prendaRepository;
        this.categoriaRepository = categoriaRepository;
        this.talleRepository = talleRepository;
        this.colorRepository = colorRepository;
    }

    /** La pantalla de inicio (HU-2 del rediseño visual): las categorías con su foto y las prendas más nuevas. */
    @Transactional(readOnly = true)
    public InicioPublico inicio() {
        List<InicioPublico.CategoriaConFoto> categorias = categoriaRepository.listarConFoto().stream()
                .map(c -> new InicioPublico.CategoriaConFoto(c.getId(), c.getNombre(), urlMediana(c.getClave())))
                .toList();
        Specification<Prenda> spec = CatalogoSpecs.activas().and(CatalogoSpecs.ordenar(Orden.NUEVAS));
        return new InicioPublico(categorias, aTarjetas(prendaRepository
                .findAll(spec, PageRequest.of(0, RECIEN_LLEGADAS))).getContent());
    }

    /** Las opciones de filtro que devuelven algo (CA-6, CA-7, RN-5). Son 3 consultas chicas. */
    @Transactional(readOnly = true)
    public FiltrosPublicos filtros() {
        return new FiltrosPublicos(
                categoriaRepository.listarConPrendasActivas().stream()
                        .map(c -> new FiltrosPublicos.Opcion(c.getId(), c.getNombre()))
                        .toList(),
                talleRepository.listarConStockEnPrendasActivas().stream()
                        .map(t -> new FiltrosPublicos.Opcion(t.getId(), t.getNombre()))
                        .toList(),
                colorRepository.listarConStockEnPrendasActivas().stream()
                        .map(c -> new FiltrosPublicos.ColorOpcion(c.getId(), c.getNombre(), c.getHex()))
                        .toList());
    }

    /**
     * Una página de la grilla (HU-003.1 y HU-003.2). Todos los filtros son opcionales y se combinan.
     * Siempre son 3 consultas, como en el admin: la página, el stock de esas prendas y sus portadas.
     *
     * @param orden  null = las más nuevas primero (CA-12). Las sin stock van al final siempre (RN-3)
     * @param pagina empieza en 0; un número negativo se toma como 0
     */
    @Transactional(readOnly = true)
    public PaginaResponse<PrendaPublicaTarjeta> listar(String texto, Long categoriaId, List<Long> talleIds,
            List<Long> colorIds, Orden orden, int pagina) {
        // Sin Sort: el orden lo pone CatalogoSpecs.ordenar (ver ahí por qué)
        Pageable pageable = PageRequest.of(Math.max(pagina, 0), TAMANIO_PAGINA);
        Specification<Prenda> spec = CatalogoSpecs.filtrar(texto, categoriaId, talleIds, colorIds)
                .and(CatalogoSpecs.ordenar(orden == null ? Orden.NUEVAS : orden));
        return PaginaResponse.de(aTarjetas(prendaRepository.findAll(spec, pageable)));
    }

    /** Suma a cada prenda de la página su portada y si tiene stock, con 2 consultas para todas. */
    private Page<PrendaPublicaTarjeta> aTarjetas(Page<Prenda> prendas) {
        List<Long> ids = prendas.map(Prenda::getId).getContent();
        Map<Long, Long> stock = ids.isEmpty() ? Map.of() : prendaRepository.sumarStock(ids).stream()
                .collect(Collectors.toMap(StockDePrenda::getPrendaId, StockDePrenda::getStock));
        Map<Long, String> portadas = ids.isEmpty() ? Map.of() : prendaRepository.buscarPortadas(ids).stream()
                .collect(Collectors.toMap(PortadaDePrenda::getPrendaId, PortadaDePrenda::getClave,
                        (primera, otra) -> primera));

        return prendas.map(p -> new PrendaPublicaTarjeta(
                p.getId(),
                p.getNombre(),
                p.getPrecio(),
                urlMediana(portadas.get(p.getId())),
                stock.getOrDefault(p.getId(), 0L) == 0));
    }

    private static String urlMediana(String clave) {
        return clave == null ? null : FotoUrls.urlMediana(clave);
    }

    /**
     * El detalle de una prenda activa (CA-14). Si no existe o está inactiva, el error es el mismo
     * (404): un link viejo no revela que la prenda sigue cargada en el panel (CA-25, RN-1).
     */
    @Transactional(readOnly = true)
    public PrendaPublicaDetalle detalle(Long id) {
        Prenda prenda = prendaRepository.findDetalleById(id)
                .filter(Prenda::isActiva)
                .orElseThrow(() -> new RecursoNoEncontradoException("Esta prenda ya no está disponible"));

        List<VariantePublica> variantes = prenda.getVariantes().stream()
                .sorted(ORDEN_VARIANTES)
                .map(CatalogoService::aVariante)
                .toList();
        List<FotoResponse> fotos = prenda.getFotos().stream()
                .sorted(Comparator.comparingInt(FotoPrenda::getOrden))
                .map(FotoResponse::de)
                .toList();

        return new PrendaPublicaDetalle(prenda.getId(), prenda.getNombre(), prenda.getDescripcion(),
                prenda.getCategoria().getId(), prenda.getCategoria().getNombre(), prenda.getPrecio(), fotos, variantes,
                variantes.stream().noneMatch(VariantePublica::disponible));
    }

    static VariantePublica aVariante(Variante v) {
        return new VariantePublica(
                v.getTalle().getId(), v.getTalle().getNombre(), v.getTalle().getOrden(),
                v.getColor().getId(), v.getColor().getNombre(), v.getColor().getHex(),
                disponible(v.getStock()), AvisoStock.de(v.getStock()));
    }

    static boolean disponible(int stock) {
        return stock > 0;
    }

}

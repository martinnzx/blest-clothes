package com.blest.catalogo.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.dto.PrendaTarjetaResponse;
import com.blest.catalogo.foto.FotoUrls;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.PrendaRepository.PortadaDePrenda;
import com.blest.catalogo.repository.PrendaRepository.StockDePrenda;
import com.blest.catalogo.repository.PrendaSpecs;
import com.blest.shared.PaginaResponse;

/**
 * El listado de prendas del panel (HU-002.9): búsqueda, filtros y paginación.
 * Está separado de PrendaService porque es solo lectura y usa sus propias consultas.
 *
 * Siempre son las mismas consultas, sin importar cuántas prendas haya en la página (sin N+1):
 * 1. la página de prendas, con su categoría (más el total, si hace falta para paginar);
 * 2. el stock total de esas prendas;
 * 3. sus portadas.
 */
@Service
public class PrendaListadoService {

    /**
     * Orden fijo (CA-28): primero las modificadas más recientemente. El id desempata, así dos prendas con
     * la misma fecha no cambian de lugar entre una página y la siguiente. No se acepta "sort" de afuera:
     * así no hace falta una lista blanca de campos.
     */
    static final Sort ORDEN = Sort.by(Sort.Order.desc("actualizadoEn"), Sort.Order.desc("id"));

    private final PrendaRepository repository;

    public PrendaListadoService(PrendaRepository repository) {
        this.repository = repository;
    }

    /**
     * @param texto       busca en el nombre (vacío = sin filtro)
     * @param categoriaId solo de esta categoría (null = todas)
     * @param activa      solo activas o solo inactivas (null = todas)
     * @param pageable    número y tamaño de página; el tamaño ya viene limitado a 50 (application.yml)
     */
    @Transactional(readOnly = true)
    public PaginaResponse<PrendaTarjetaResponse> listar(String texto, Long categoriaId, Boolean activa,
            Pageable pageable) {
        Pageable conOrdenFijo = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), ORDEN);
        Page<Prenda> pagina = repository.findAll(PrendaSpecs.filtrar(texto, categoriaId, activa), conOrdenFijo);

        List<Long> ids = pagina.map(Prenda::getId).getContent();
        // Con la página vacía no hace falta preguntar nada más
        Map<Long, Long> stock = ids.isEmpty() ? Map.of() : repository.sumarStock(ids).stream()
                .collect(Collectors.toMap(StockDePrenda::getPrendaId, StockDePrenda::getStock));
        Map<Long, String> portadas = ids.isEmpty() ? Map.of() : repository.buscarPortadas(ids).stream()
                // (primera, otra) -> primera: si hubiera dos portadas, gana la de id más bajo en vez de fallar
                .collect(Collectors.toMap(PortadaDePrenda::getPrendaId, PortadaDePrenda::getClave,
                        (primera, otra) -> primera));

        return PaginaResponse.de(pagina.map(p -> new PrendaTarjetaResponse(
                p.getId(),
                p.getNombre(),
                p.getCategoria().getNombre(),
                p.getPrecio(),
                p.isActiva(),
                stock.getOrDefault(p.getId(), 0L),
                portadas.containsKey(p.getId()) ? FotoUrls.urlMiniatura(portadas.get(p.getId())) : null)));
    }
}

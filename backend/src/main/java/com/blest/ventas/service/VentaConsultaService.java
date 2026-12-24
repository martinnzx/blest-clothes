package com.blest.ventas.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.repository.PrendaRepository;
import com.blest.shared.PaginaResponse;
import com.blest.shared.RecursoNoEncontradoException;
import com.blest.shared.ZonaNegocio;
import com.blest.ventas.domain.Venta;
import com.blest.ventas.dto.ResumenVentasResponse;
import com.blest.ventas.dto.VentaDetalleResponse;
import com.blest.ventas.dto.VentaTarjetaResponse;
import com.blest.ventas.repository.VentaRepository;
import com.blest.ventas.repository.VentaRepository.UnidadesDeVenta;

/**
 * Consultas de solo lectura sobre las ventas: listado paginado, resumen por período y detalle
 * (HU-005.4).
 */
@Service
public class VentaConsultaService {

    /** Orden fijo (CA-16): por fecha de venta descendente y, en el mismo día, última cargada primero. */
    static final Sort ORDEN = Sort.by(Sort.Order.desc("fecha"), Sort.Order.desc("id"));

    private final VentaRepository repository;
    private final PrendaRepository prendaRepository;
    private final Clock clock;

    public VentaConsultaService(VentaRepository repository, PrendaRepository prendaRepository, Clock clock) {
        this.repository = repository;
        this.prendaRepository = prendaRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<VentaTarjetaResponse> listar(Periodo periodo, Pageable pageable) {
        LocalDate desde = fechaInicio(periodo);
        Pageable conOrdenFijo = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), ORDEN);
        Page<Venta> pagina = repository.findByFechaGreaterThanEqual(desde, conOrdenFijo);

        List<Long> ids = pagina.map(Venta::getId).getContent();
        Map<Long, Long> unidades = ids.isEmpty() ? Map.of() : repository.sumarUnidades(ids).stream()
                .collect(Collectors.toMap(UnidadesDeVenta::getVentaId, UnidadesDeVenta::getUnidades));

        return PaginaResponse.de(pagina.map(v -> new VentaTarjetaResponse(
                v.getId(),
                v.getFecha(),
                v.getTotal(),
                unidades.getOrDefault(v.getId(), 0L),
                v.isAnulada())));
    }

    @Transactional(readOnly = true)
    public ResumenVentasResponse resumen(Periodo periodo) {
        return repository.resumirDesde(fechaInicio(periodo));
    }

    @Transactional(readOnly = true)
    public VentaDetalleResponse detalle(Long id) {
        Venta venta = repository.findDetalleConVariantesById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la venta"));
        return VentaDetalleResponse.de(venta, prendaRepository.clavesDePortada(venta.idsDePrendas()));
    }

    private LocalDate fechaInicio(Periodo periodo) {
        Periodo efectivo = periodo != null ? periodo : Periodo.TODAS;
        return efectivo.desde(ZonaNegocio.hoy(clock));
    }
}

package com.blest.dashboard.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.foto.FotoUrls;
import com.blest.catalogo.publico.CatalogoService;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.PrendaRepository.PortadaDePrenda;
import com.blest.catalogo.repository.VarianteRepository;
import com.blest.dashboard.dto.AlertaStockResponse;
import com.blest.dashboard.dto.DashboardResponse;
import com.blest.dashboard.dto.MasVendidaResponse;
import com.blest.dashboard.dto.VarianteEnAlertaResponse;
import com.blest.shared.ZonaNegocio;
import com.blest.ventas.dto.ResumenVentasResponse;
import com.blest.ventas.repository.VentaRepository;
import com.blest.ventas.repository.VentaRepository.PrendaMasVendida;
import com.blest.ventas.service.Periodo;

/**
 * Calcula los datos del dashboard del panel en el momento, sin modificar estado (RN-6).
 *
 * Siempre hace como máximo 5 consultas (sin N+1):
 * 1. variantes con stock bajo de prendas activas;
 * 2. resumen de ventas de hoy;
 * 3. resumen de ventas del mes;
 * 4. las 5 prendas más vendidas del mes;
 * 5. portadas de las prendas que aparecen en alertas o más vendidas (solo si hay ids).
 */
@Service
public class DashboardService {

    private static final int LIMITE_MAS_VENDIDAS = 5;

    private final VarianteRepository varianteRepository;
    private final VentaRepository ventaRepository;
    private final PrendaRepository prendaRepository;
    private final Clock clock;

    public DashboardService(
            VarianteRepository varianteRepository,
            VentaRepository ventaRepository,
            PrendaRepository prendaRepository,
            Clock clock) {
        this.varianteRepository = varianteRepository;
        this.ventaRepository = ventaRepository;
        this.prendaRepository = prendaRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardResponse obtener() {
        LocalDate hoy = ZonaNegocio.hoy(clock);
        LocalDate inicioHoy = Periodo.HOY.desde(hoy);
        LocalDate inicioMes = Periodo.MES.desde(hoy);

        List<Variante> variantesEnAlerta = varianteRepository.buscarConStockHasta(CatalogoService.POCAS_UNIDADES);
        ResumenVentasResponse ventasHoy = ventaRepository.resumirDesde(inicioHoy);
        ResumenVentasResponse ventasMes = ventaRepository.resumirDesde(inicioMes);
        List<PrendaMasVendida> topVentas = ventaRepository.buscarMasVendidas(inicioMes, Limit.of(LIMITE_MAS_VENDIDAS));

        Set<Long> prendaIds = new LinkedHashSet<>();
        for (Variante variante : variantesEnAlerta) {
            prendaIds.add(variante.getPrenda().getId());
        }
        for (PrendaMasVendida vendida : topVentas) {
            prendaIds.add(vendida.getPrendaId());
        }

        Map<Long, String> portadas = prendaIds.isEmpty()
                ? Map.of()
                : prendaRepository.buscarPortadas(prendaIds).stream()
                        .collect(Collectors.toMap(
                                PortadaDePrenda::getPrendaId,
                                PortadaDePrenda::getClave,
                                (primera, otra) -> primera));

        List<AlertaStockResponse> alertas = agruparYOrdenarAlertas(variantesEnAlerta, portadas);
        List<MasVendidaResponse> masVendidas = topVentas.stream()
                .map(v -> new MasVendidaResponse(
                        v.getPrendaId(),
                        v.getNombre(),
                        portadaDe(portadas, v.getPrendaId()),
                        v.isActiva(),
                        v.getUnidades()))
                .toList();

        return new DashboardResponse(alertas, ventasHoy, ventasMes, masVendidas);
    }

    private List<AlertaStockResponse> agruparYOrdenarAlertas(
            List<Variante> variantesEnAlerta, Map<Long, String> portadas) {
        Map<Long, List<Variante>> porPrenda = new LinkedHashMap<>();
        for (Variante variante : variantesEnAlerta) {
            porPrenda.computeIfAbsent(variante.getPrenda().getId(), id -> new ArrayList<>()).add(variante);
        }

        // Orden estable: primero prendas con alguna variante por agotarse (stock > 0) y luego las agotadas (CA-5).
        return porPrenda.values().stream()
                .map(grupo -> {
                    Prenda prenda = grupo.getFirst().getPrenda();
                    List<VarianteEnAlertaResponse> variantes = grupo.stream()
                            .map(v -> new VarianteEnAlertaResponse(
                                    v.getTalle().getNombre(),
                                    v.getColor().getNombre(),
                                    v.getStock()))
                            .toList();
                    return new AlertaStockResponse(
                            prenda.getId(),
                            prenda.getNombre(),
                            portadaDe(portadas, prenda.getId()),
                            variantes);
                })
                .sorted(Comparator.comparing(a -> a.variantes().stream().noneMatch(v -> v.stock() > 0)))
                .toList();
    }

    private String portadaDe(Map<Long, String> portadas, Long prendaId) {
        String clave = portadas.get(prendaId);
        return clave != null ? FotoUrls.urlMiniatura(clave) : null;
    }
}

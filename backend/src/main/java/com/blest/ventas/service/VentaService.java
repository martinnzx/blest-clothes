package com.blest.ventas.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.catalogo.repository.VarianteRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DatosInvalidosException;
import com.blest.shared.RecursoNoEncontradoException;
import com.blest.shared.ZonaNegocio;
import com.blest.ventas.domain.DetalleVenta;
import com.blest.ventas.domain.Venta;
import com.blest.ventas.dto.LineaVentaRequest;
import com.blest.ventas.dto.VentaDetalleResponse;
import com.blest.ventas.dto.VentaRequest;
import com.blest.ventas.repository.VentaRepository;

/**
 * Registro de ventas en una sola transacción (RN-1).
 * Bloquea las prendas involucradas en orden ascendente para evitar deadlocks y garantizar que
 * dos ventas simultáneas (o una venta y un ajuste de stock a mano) nunca dejen stock negativo.
 */
@Service
public class VentaService {

    /** Ataja errores al escribir el año (0026 en vez de 2026): esa venta no aparecería en ningún período. */
    static final LocalDate FECHA_MINIMA = LocalDate.of(2020, 1, 1);

    static final String FECHA_FUTURA = "La fecha de la venta no puede ser futura.";
    static final String FECHA_MUY_VIEJA = "Revisá el año de la fecha: no puede ser anterior a 2020.";
    static final String VARIANTE_REPETIDA = "No se puede repetir la misma combinación en una venta.";
    static final String VARIANTE_INEXISTENTE = "Una de las prendas elegidas ya no existe. Quitala de la venta y elegila de nuevo.";
    static final String YA_ANULADA = "Esta venta ya está anulada.";

    private final VentaRepository ventaRepository;
    private final VarianteRepository varianteRepository;
    private final PrendaRepository prendaRepository;
    private final Clock clock;

    public VentaService(VentaRepository ventaRepository,
            VarianteRepository varianteRepository,
            PrendaRepository prendaRepository,
            Clock clock) {
        this.ventaRepository = ventaRepository;
        this.varianteRepository = varianteRepository;
        this.prendaRepository = prendaRepository;
        this.clock = clock;
    }

    /** Resultado del registro: indica si la venta se creó ahora (201) o ya existía por idempotencia (200). */
    public record ResultadoRegistro(VentaDetalleResponse venta, boolean creada) {
    }

    @Transactional
    public ResultadoRegistro registrar(VentaRequest request) {
        LocalDate hoy = ZonaNegocio.hoy(clock);
        if (request.fecha().isAfter(hoy)) {
            throw new DatosInvalidosException(FECHA_FUTURA);
        }
        if (request.fecha().isBefore(FECHA_MINIMA)) {
            throw new DatosInvalidosException(FECHA_MUY_VIEJA);
        }

        List<Long> varianteIds = extraerVariantesSinRepetir(request.lineas());

        // 1. Bloquear todas las prendas involucradas en orden ascendente antes de leer entidades.
        List<Long> prendaIds = varianteRepository.buscarPrendaIds(varianteIds);
        for (Long prendaId : prendaIds) {
            prendaRepository.bloquear(prendaId);
        }

        // 2. Idempotencia: si esta clave ya se registró, devolver esa venta sin tocar el stock.
        Optional<Venta> existente = ventaRepository.findByClave(request.clave());
        if (existente.isPresent()) {
            return new ResultadoRegistro(aDetalle(existente.get()), false);
        }

        // 3. Recién después del bloqueo, cargar las variantes con su stock actualizado.
        Map<Long, Variante> variantesPorId = varianteRepository.findAllByIdIn(varianteIds).stream()
                .collect(Collectors.toMap(Variante::getId, Function.identity()));
        if (variantesPorId.size() < varianteIds.size()) {
            throw new ConflictoException(VARIANTE_INEXISTENTE);
        }

        // 4. Controlar el stock de TODAS las líneas antes de descontar nada (CA-13).
        controlarStock(request.lineas(), variantesPorId);

        // 5. Descontar, registrar el cambio una vez por prenda, calcular el subtotal y guardar.
        Instant ahora = clock.instant();
        long subtotal = 0;
        Set<Prenda> prendasModificadas = new LinkedHashSet<>();
        List<DetalleVenta> detalles = new ArrayList<>(request.lineas().size());

        for (LineaVentaRequest linea : request.lineas()) {
            Variante variante = variantesPorId.get(linea.varianteId());
            int cantidad = linea.cantidad().intValueExact();
            variante.descontar(cantidad);
            prendasModificadas.add(variante.getPrenda());
            subtotal += (long) variante.getPrenda().getPrecio() * cantidad;
            detalles.add(new DetalleVenta(variante, cantidad));
        }

        for (Prenda prenda : prendasModificadas) {
            prenda.registrarCambio(ahora);
        }

        Venta venta = new Venta(
                request.clave(),
                request.fecha(),
                ahora,
                subtotal,
                request.total().longValueExact(),
                request.medioPago());
        detalles.forEach(venta::agregarDetalle);

        Venta guardada = ventaRepository.save(venta);
        return new ResultadoRegistro(aDetalle(guardada), true);
    }

    /**
     * Anula una venta en una sola transacción (CA-21, CA-22, RN-1): bloquea la venta para evitar
     * doble anulación concurrente, bloquea las prendas por id ascendente, recién ahí carga las
     * variantes, devuelve el stock y marca anuladaEn.
     */
    @Transactional
    public VentaDetalleResponse anular(Long id) {
        ventaRepository.bloquear(id);
        Venta venta = ventaRepository.findDetalleById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la venta"));
        if (venta.isAnulada()) {
            throw new ConflictoException(YA_ANULADA);
        }

        List<Long> varianteIds = venta.getDetalles().stream()
                .map(d -> d.getVariante().getId())
                .toList();
        List<Long> prendaIds = varianteRepository.buscarPrendaIds(varianteIds);
        for (Long prendaId : prendaIds) {
            prendaRepository.bloquear(prendaId);
        }

        Map<Long, Variante> variantesPorId = varianteRepository.findAllByIdIn(varianteIds).stream()
                .collect(Collectors.toMap(Variante::getId, Function.identity()));

        Instant ahora = clock.instant();
        Set<Prenda> prendasModificadas = new LinkedHashSet<>();
        for (DetalleVenta detalle : venta.getDetalles()) {
            Variante variante = variantesPorId.get(detalle.getVariante().getId());
            variante.reponer(detalle.getCantidad());
            prendasModificadas.add(variante.getPrenda());
        }
        for (Prenda prenda : prendasModificadas) {
            prenda.registrarCambio(ahora);
        }

        venta.anular(ahora);
        return aDetalle(venta);
    }

    private VentaDetalleResponse aDetalle(Venta venta) {
        return VentaDetalleResponse.de(venta, prendaRepository.clavesDePortada(venta.idsDePrendas()));
    }

    private List<Long> extraerVariantesSinRepetir(List<LineaVentaRequest> lineas) {
        Set<Long> vistas = new HashSet<>(lineas.size());
        List<Long> ids = new ArrayList<>(lineas.size());
        for (LineaVentaRequest linea : lineas) {
            if (!vistas.add(linea.varianteId())) {
                throw new DatosInvalidosException(VARIANTE_REPETIDA);
            }
            ids.add(linea.varianteId());
        }
        return ids;
    }

    private void controlarStock(List<LineaVentaRequest> lineas, Map<Long, Variante> variantesPorId) {
        List<String> faltantes = new ArrayList<>();
        for (LineaVentaRequest linea : lineas) {
            Variante variante = variantesPorId.get(linea.varianteId());
            int cantidad = linea.cantidad().intValueExact();
            if (cantidad > variante.getStock()) {
                faltantes.add("No alcanza el stock de %s (%s · %s): quedan %d.".formatted(
                        variante.getPrenda().getNombre(),
                        variante.getTalle().getNombre(),
                        variante.getColor().getNombre(),
                        variante.getStock()));
            }
        }
        if (!faltantes.isEmpty()) {
            throw new ConflictoException(String.join(" ", faltantes));
        }
    }
}

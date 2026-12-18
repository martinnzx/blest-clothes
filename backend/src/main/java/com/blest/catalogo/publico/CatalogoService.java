package com.blest.catalogo.publico;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Variante;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.repository.PrendaRepository;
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

    private final PrendaRepository prendaRepository;

    public CatalogoService(PrendaRepository prendaRepository) {
        this.prendaRepository = prendaRepository;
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
                prenda.getCategoria().getNombre(), prenda.getPrecio(), fotos, variantes,
                variantes.stream().noneMatch(VariantePublica::disponible));
    }

    static VariantePublica aVariante(Variante v) {
        return new VariantePublica(
                v.getTalle().getId(), v.getTalle().getNombre(), v.getTalle().getOrden(),
                v.getColor().getId(), v.getColor().getNombre(), v.getColor().getHex(),
                disponible(v.getStock()), pocasUnidades(v.getStock()));
    }

    static boolean disponible(int stock) {
        return stock > 0;
    }

    static boolean pocasUnidades(int stock) {
        return stock > 0 && stock <= POCAS_UNIDADES;
    }
}

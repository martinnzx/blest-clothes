package com.blest.ventas.service;

import org.springframework.stereotype.Component;

import com.blest.catalogo.service.VariantesVendidas;
import com.blest.ventas.repository.VentaRepository;

/**
 * Implementación de {@link VariantesVendidas} respaldada por la tabla detalle_venta.
 * Cuenta también las ventas anuladas porque siguen en el historial (RN-7).
 */
@Component
public class VariantesVendidasEnVentas implements VariantesVendidas {

    private final VentaRepository ventaRepository;

    public VariantesVendidasEnVentas(VentaRepository ventaRepository) {
        this.ventaRepository = ventaRepository;
    }

    @Override
    public boolean seVendio(Long varianteId) {
        return ventaRepository.existsByDetallesVarianteId(varianteId);
    }

    @Override
    public boolean seVendioAlguna(Long prendaId) {
        return ventaRepository.existsByDetallesVariantePrendaId(prendaId);
    }
}

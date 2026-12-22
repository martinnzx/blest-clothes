import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { mensajeDeError } from '../../../../core/api/errores';
import { formatearFecha } from '../../../../shared/fecha';
import { formatearPrecio } from '../../../../shared/precio';
import { Avisos } from '../../../../shared/ui/aviso';
import { Boton } from '../../../../shared/ui/boton';
import { MedioPago, VentaDetalle, VentasApi } from '../ventas-api';

const CONFIRMAR_ANULACION =
  '¿Anular esta venta? El stock vuelve a las prendas y no se puede deshacer.';

/**
 * Detalle completo de una venta con sus líneas históricas y la acción de anular (CA-18, CA-19,
 * CA-21, CA-22).
 */
@Component({
  selector: 'app-detalle-venta',
  imports: [RouterLink, Boton],
  templateUrl: './detalle.html',
})
export class Detalle {
  private readonly api = inject(VentasApi);
  private readonly avisos = inject(Avisos);
  protected readonly formatearPrecio = formatearPrecio;
  protected readonly formatearFecha = formatearFecha;

  private readonly id: number | null = (() => {
    const crudo = inject(ActivatedRoute).snapshot.paramMap.get('id');
    if (crudo === null || !/^[1-9]\d*$/.test(crudo)) return null;
    const numero = Number(crudo);
    return Number.isSafeInteger(numero) ? numero : null;
  })();

  protected readonly estado = signal<'cargando' | 'listo' | 'no-existe' | 'error'>(
    this.id === null ? 'no-existe' : 'cargando',
  );
  protected readonly venta = signal<VentaDetalle | null>(null);
  protected readonly anulando = signal(false);
  protected readonly errorAnulacion = signal<string | null>(null);

  protected readonly textoMedioPago = computed(() => {
    const medio: MedioPago | null = this.venta()?.medioPago ?? null;
    if (medio === 'EFECTIVO') return 'Efectivo';
    if (medio === 'TRANSFERENCIA') return 'Transferencia';
    return 'Sin especificar';
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.api.detalle(this.id).subscribe({
      next: (venta) => {
        this.venta.set(venta);
        this.estado.set('listo');
      },
      error: (e: unknown) =>
        this.estado.set(e instanceof HttpErrorResponse && e.status === 404 ? 'no-existe' : 'error'),
    });
  }

  protected anular(): void {
    const actual = this.venta();
    if (!actual || actual.anuladaEn !== null || this.anulando()) {
      return;
    }
    if (!window.confirm(CONFIRMAR_ANULACION)) {
      return;
    }

    this.anulando.set(true);
    this.errorAnulacion.set(null);
    this.api.anular(actual.id).subscribe({
      next: (anulada) => {
        this.anulando.set(false);
        this.venta.set(anulada);
        this.avisos.mostrar('Venta anulada');
      },
      error: (error: unknown) => {
        this.anulando.set(false);
        this.errorAnulacion.set(mensajeDeError(error));
      },
    });
  }
}

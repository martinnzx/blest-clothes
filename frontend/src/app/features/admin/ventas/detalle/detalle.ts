import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { mensajeDeError } from '../../../../core/api/errores';
import { fechaCompleta } from '../../../../shared/fecha';
import { formatearPrecio } from '../../../../shared/precio';
import { Avisos } from '../../../../shared/ui/aviso';
import { Boton } from '../../../../shared/ui/boton';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { Fallo } from '../../../../shared/ui/fallo';
import { Miniatura } from '../../../../shared/ui/miniatura';
import { VolverA } from '../../layout/volver-a-lista';
import { MedioPago, VentaDetalle, VentasApi } from '../ventas-api';

const NO_SE_ANULO = 'No se pudo anular la venta. Probá de nuevo.';
const ANULACION_INCIERTA =
  'No sabemos si la venta se anuló. Tocá "Reintentar" para ver cómo quedó, antes de cambiar el stock a mano.';
const ANULACION_INCIERTA_AFUERA =
  'No sabemos si la venta se anuló. Buscala en la lista de ventas, en "Todas", antes de cambiar el stock a mano.';

/**
 * Detalle completo de una venta con sus líneas históricas y la acción de anular (CA-18, CA-19,
 * CA-21, CA-22).
 */
@Component({
  selector: 'app-detalle-venta',
  imports: [Boton, Fallo, Miniatura, VolverA],
  templateUrl: './detalle.html',
})
export class Detalle {
  private readonly api = inject(VentasApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacion = inject(Confirmacion);
  private readonly router = inject(Router);
  private destruida = false;
  protected readonly formatearPrecio = formatearPrecio;
  protected readonly fechaCompleta = fechaCompleta;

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
    if (medio === 'EFECTIVO') return 'Cobrado en efectivo';
    if (medio === 'TRANSFERENCIA') return 'Cobrado por transferencia';
    return 'Medio de pago sin especificar';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destruida = true));
    this.cargar();
  }

  protected cargar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.errorAnulacion.set(null);
    this.api.detalle(this.id).subscribe({
      next: (venta) => {
        this.venta.set(venta);
        this.estado.set('listo');
      },
      error: (e: unknown) =>
        this.estado.set(e instanceof HttpErrorResponse && e.status === 404 ? 'no-existe' : 'error'),
    });
  }

  protected async anular(): Promise<void> {
    const si = await this.confirmacion.preguntar({
      titulo: '¿Anular esta venta?',
      detalle: 'El stock vuelve a las prendas y no se puede deshacer.',
      accion: 'Anular venta',
      peligro: true,
    });
    if (!si) return;
    const actual = this.venta();
    if (!actual || actual.anuladaEn !== null || this.anulando()) {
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
      error: (error: unknown) => this.alFallarAnulacion(actual.id, error),
    });
  }

  /**
   * Un error no alcanza para saber si se anuló: pudo anularse y perderse la respuesta. Por eso se vuelve a
   * pedir la venta y se muestra su estado real, así la dueña no sube el stock a mano de más.
   */
  private alFallarAnulacion(id: number, error: unknown): void {
    const sesionVencida = error instanceof HttpErrorResponse && error.status === 401;
    if (sesionVencida || this.seEstaYendo()) {
      this.anulando.set(false);
      this.avisos.mostrarError(ANULACION_INCIERTA_AFUERA);
      return;
    }
    this.api.detalle(id).subscribe({
      next: (venta) => {
        this.anulando.set(false);
        this.venta.set(venta);
        if (venta.anuladaEn !== null) {
          this.avisos.mostrar('Venta anulada');
        } else if (this.seEstaYendo()) {
          this.avisos.mostrarError(ANULACION_INCIERTA_AFUERA);
        } else {
          this.errorAnulacion.set(mensajeDeError(error, NO_SE_ANULO));
        }
      },
      error: () => {
        this.anulando.set(false);
        this.errorAnulacion.set(ANULACION_INCIERTA);
        this.estado.set('error'); // "Reintentar" vuelve a pedir la venta
        if (this.seEstaYendo()) this.avisos.mostrarError(ANULACION_INCIERTA_AFUERA);
      },
    });
  }

  /** true si ya salió de la pantalla o está saliendo (la otra puede tardar en descargarse). */
  private seEstaYendo(): boolean {
    return this.destruida || this.router.currentNavigation() !== null;
  }
}

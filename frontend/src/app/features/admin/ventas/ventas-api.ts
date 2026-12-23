import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, tap, timeout } from 'rxjs';

import { ESPERA_MAXIMA } from '../../../core/api/espera';
import { Pagina } from '../../../core/api/pagina';

export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA';

export type PeriodoVentas = 'hoy' | 'semana' | 'mes' | 'todas';

export interface PedidoLineaVenta {
  varianteId: number;
  cantidad: number;
}

export interface PedidoVenta {
  clave: string;
  fecha: string;
  total: number;
  medioPago: MedioPago | null;
  lineas: PedidoLineaVenta[];
}

export interface LineaVentaDetalle {
  prendaId: number;
  prenda: string;
  talle: string;
  color: string;
  precioUnitario: number;
  cantidad: number;
  /** La miniatura de la portada actual de la prenda; null si no tiene fotos. */
  portadaUrl: string | null;
}

export interface VentaDetalle {
  id: number;
  fecha: string;
  creadoEn: string;
  subtotal: number;
  total: number;
  medioPago: MedioPago | null;
  anuladaEn: string | null;
  lineas: LineaVentaDetalle[];
}

export interface VentaTarjeta {
  id: number;
  fecha: string;
  total: number;
  unidades: number;
  anulada: boolean;
}

export interface ResumenVentas {
  cantidad: number;
  total: number;
}

const URL = '/api/admin/ventas';

/** Todas las URLs del módulo de ventas (HU-005.1 a HU-005.5). */
@Service()
export class VentasApi {
  private readonly http = inject(HttpClient);

  private readonly _cambios = signal(0);
  /**
   * Sube cada vez que termina un registro o una anulación, bien o mal (si falló, igual puede haberse guardado).
   * La lista de ventas la mira para recargarse si estaba abierta mientras el pedido viajaba.
   */
  readonly cambios = this._cambios.asReadonly();

  registrar(pedido: PedidoVenta): Observable<VentaDetalle> {
    return this.enviar(URL, pedido);
  }

  listar(periodo: PeriodoVentas, pagina: number): Observable<Pagina<VentaTarjeta>> {
    const params = new HttpParams().set('periodo', periodo).set('page', pagina);
    return this.http.get<Pagina<VentaTarjeta>>(URL, { params });
  }

  resumen(periodo: PeriodoVentas): Observable<ResumenVentas> {
    const params = new HttpParams().set('periodo', periodo);
    return this.http.get<ResumenVentas>(`${URL}/resumen`, { params });
  }

  detalle(id: number): Observable<VentaDetalle> {
    return this.http.get<VentaDetalle>(`${URL}/${id}`);
  }

  anular(id: number): Observable<VentaDetalle> {
    return this.enviar(`${URL}/${id}/anulacion`, {});
  }

  private enviar(url: string, cuerpo: unknown): Observable<VentaDetalle> {
    const termino = () => this._cambios.update((n) => n + 1);
    return this.http.post<VentaDetalle>(url, cuerpo).pipe(
      // Con muy mala señal la conexión puede quedar colgada varios minutos, con la pantalla bloqueada
      timeout(ESPERA_MAXIMA),
      tap({ next: termino, error: termino }),
    );
  }
}

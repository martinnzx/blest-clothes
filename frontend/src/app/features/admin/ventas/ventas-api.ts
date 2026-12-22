import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';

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

  registrar(pedido: PedidoVenta): Observable<VentaDetalle> {
    return this.http.post<VentaDetalle>(URL, pedido);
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
    return this.http.post<VentaDetalle>(`${URL}/${id}/anulacion`, {});
  }
}

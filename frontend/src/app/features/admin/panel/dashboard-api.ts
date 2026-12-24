import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { ESPERA_MAXIMA } from '../../../core/api/espera';
import { ResumenVentas } from '../ventas/ventas-api';

export interface VarianteEnAlerta {
  talle: string;
  color: string;
  stock: number;
}

export interface AlertaStock {
  prendaId: number;
  nombre: string;
  portadaUrl: string | null;
  variantes: VarianteEnAlerta[];
}

export interface MasVendida {
  prendaId: number;
  nombre: string;
  portadaUrl: string | null;
  activa: boolean;
  unidades: number;
}

export interface Dashboard {
  alertas: AlertaStock[];
  hoy: ResumenVentas;
  mes: ResumenVentas;
  masVendidas: MasVendida[];
}

/** Pedido único de datos del inicio del panel (GET /api/admin/dashboard). */
@Service()
export class DashboardApi {
  private readonly http = inject(HttpClient);

  obtener(): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/admin/dashboard').pipe(timeout(ESPERA_MAXIMA));
  }
}

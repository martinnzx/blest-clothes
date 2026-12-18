import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** Lo que devuelve GET /api/admin/me (AdminResponse en el backend). */
export interface Admin {
  email: string;
}

/**
 * Los pedidos generales del panel. Las pantallas no usan HttpClient directo (CA-32): así las URLs
 * están en un solo lugar y en los tests se pueden reemplazar.
 */
@Service()
export class AdminApi {
  private readonly http = inject(HttpClient);

  me(): Observable<Admin> {
    return this.http.get<Admin>('/api/admin/me');
  }
}

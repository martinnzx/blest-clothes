import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

import { Auth } from '../../../core/auth/auth';

/** Lo que devuelve GET /api/admin/me (AdminResponse en el backend). */
interface Admin {
  email: string;
}

/**
 * Panel mínimo de la admin: saluda y permite cerrar sesión (CA-6).
 * La feature 002 lo reemplaza por la gestión real del catálogo.
 */
@Component({
  selector: 'app-panel',
  templateUrl: './panel.html',
})
export class Panel {
  private readonly auth = inject(Auth);

  /** El email de la admin; null mientras carga. */
  protected readonly email = signal<string | null>(null);

  constructor() {
    // Pedido protegido: el interceptor le pega la pulsera. Si respondiera 401, el mismo interceptor
    // cierra la sesión y manda al login, así que acá no hace falta manejar ese caso.
    inject(HttpClient)
      .get<Admin>('/api/admin/me')
      .subscribe((admin) => this.email.set(admin.email));
  }

  protected cerrarSesion(): void {
    this.auth.logout();
  }
}

import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Boton } from '../../../shared/ui/boton';
import { AdminApi } from '../admin-api';

/**
 * El inicio del panel: saluda y tiene accesos a lo más usado.
 * Si el backend falla, muestra un error con "Reintentar" en vez de quedar vacío (CA-32).
 * Cerrar sesión está en la barra de abajo (Layout).
 */
@Component({
  selector: 'app-panel',
  imports: [RouterLink, Boton],
  templateUrl: './panel.html',
})
export class Panel {
  private readonly api = inject(AdminApi);

  /** El email de la admin; null mientras carga o si falló. */
  protected readonly email = signal<string | null>(null);
  protected readonly error = signal(false);

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.error.set(false);
    // Si respondiera 401, el interceptor cierra la sesión y manda al login: acá no hace falta manejarlo.
    this.api.me().subscribe({
      next: (admin) => this.email.set(admin.email),
      error: () => this.error.set(true),
    });
  }
}

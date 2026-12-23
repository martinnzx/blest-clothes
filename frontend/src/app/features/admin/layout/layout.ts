import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Auth } from '../../../core/auth/auth';
import { Aviso } from '../../../shared/ui/aviso';
import { HojaConfirmacion } from '../../../shared/ui/confirmacion';

/**
 * El "marco" de todas las pantallas del panel: arriba el contenido de la pantalla actual
 * (<router-outlet>) y abajo una barra fija con Inicio · Prendas · Ventas · Listas · Salir.
 *
 * Es una ruta padre con hijas (app.routes.ts): Angular dibuja este componente una sola vez y va
 * cambiando solo lo de adentro del <router-outlet> cuando la dueña navega.
 * La barra va abajo porque ahí llega el pulgar (constitution §7).
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Aviso, HojaConfirmacion],
  templateUrl: './layout.html',
})
export class Layout {
  private readonly auth = inject(Auth);

  protected salir(): void {
    this.auth.logout(); // CA-6 de la 001
  }
}

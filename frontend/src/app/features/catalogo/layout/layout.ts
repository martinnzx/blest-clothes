import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { AccionesFijas } from '../../../shared/ui/accion-fija';
import { Barra, DestinoBarra } from '../../../shared/ui/barra';
import { Logo } from '../../../shared/ui/logo';
import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';

/**
 * El marco de las pantallas públicas: arriba el logo, que lleva al inicio y se va al deslizar, y abajo la barra
 * con Inicio, Catálogo, Buscar y WhatsApp (CA-14 a CA-17 del rediseño visual). Sin pie de página.
 *
 * Es una ruta padre, como la del panel, así lo público y el admin no se mezclan.
 */
@Component({
  selector: 'app-catalogo-layout',
  imports: [Barra, Logo, RouterLink, RouterOutlet],
  template: `
    <div class="flex min-h-dvh flex-col">
      <header class="px-3 pt-2.5 pb-3 text-center">
        <a routerLink="/" aria-label="Blest, ir al inicio" class="inline-block">
          <app-logo tamanio="mediano" />
        </a>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-4 pt-3 pb-8">
        <router-outlet />
      </main>

      @if (!accionesFijas.hay()) {
        <app-barra etiqueta="Principal" [destinos]="destinos" />
      }
    </div>
  `,
})
export class Layout {
  protected readonly accionesFijas = inject(AccionesFijas);

  // Hasta la T07 el inicio y el catálogo son la misma pantalla: se marca "Catálogo", que es lo que se ve
  protected readonly destinos: DestinoBarra[] = [
    { texto: 'Inicio', icono: 'inicio', ruta: '/', exacta: true, marcar: false },
    { texto: 'Catálogo', icono: 'percha', ruta: '/', exacta: true },
    { texto: 'Buscar', icono: 'buscar', ruta: '/', marcar: false, conservarFiltros: true },
    { texto: 'WhatsApp', icono: 'whatsapp', enlace: linkWhatsApp(MENSAJE_GENERAL) },
  ];
}

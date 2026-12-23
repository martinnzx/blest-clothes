import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { datosDeLaPantalla } from '../../../shared/datos-de-ruta';
import { AccionesFijas } from '../../../shared/ui/accion-fija';
import { Barra, DestinoBarra } from '../../../shared/ui/barra';
import { Logo } from '../../../shared/ui/logo';
import { Buscador } from '../buscador';
import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';

/** Lo que cada ruta del catálogo le dice al marco, en su `data` (app.routes.ts). */
export interface MarcoCatalogo {
  /** La cinta de avisos arriba de todo: solo en el inicio (CA-6 del rediseño visual). */
  cinta?: boolean;
}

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
      @if (datos().cinta) {
        <p class="bg-tinta px-3 py-1.75 text-center text-sm leading-5 text-blanco">
          Envíos a todo el país. Comprás por WhatsApp
        </p>
      }

      <header class="px-3 pt-2.5 pb-3 text-center">
        <a routerLink="/" aria-label="Blest, ir al inicio" class="inline-block">
          <app-logo tamanio="mediano" />
        </a>
      </header>

      <!-- Sin márgenes: las fotos llegan a los bordes, y cada pantalla pone los de su texto -->
      <main class="flex-1">
        <router-outlet />
      </main>

      @if (!accionesFijas.hay()) {
        <app-barra etiqueta="Principal" [destinos]="destinos" />
      }
    </div>
  `,
})
export class Layout {
  private readonly buscador = inject(Buscador);
  protected readonly accionesFijas = inject(AccionesFijas);
  protected readonly datos = datosDeLaPantalla<MarcoCatalogo>();

  protected readonly destinos: DestinoBarra[] = [
    { texto: 'Inicio', icono: 'inicio', ruta: '/', exacta: true },
    { texto: 'Catálogo', icono: 'percha', ruta: '/prendas' },
    {
      texto: 'Buscar',
      icono: 'buscar',
      ruta: '/prendas',
      marcar: false,
      conservarFiltros: true,
      alTocar: () => this.buscador.pedir(),
    },
    { texto: 'WhatsApp', icono: 'whatsapp', enlace: linkWhatsApp(MENSAJE_GENERAL) },
  ];
}

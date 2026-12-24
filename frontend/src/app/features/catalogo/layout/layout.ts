import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { datosDeLaPantalla } from '../../../shared/datos-de-ruta';
import { AccionesFijas } from '../../../shared/ui/accion-fija';
import { Barra, DestinoBarra, detectorDeDestino, tocarDestino } from '../../../shared/ui/barra';
import { Icono } from '../../../shared/ui/icono';
import { Logo } from '../../../shared/ui/logo';
import { Buscador } from '../buscador';
import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';

/** Lo que cada ruta del catálogo le dice al marco, en su `data` (app.routes.ts). */
export interface MarcoCatalogo {
  /** La cinta de avisos arriba de todo: solo en el inicio (CA-6 del rediseño visual). */
  cinta?: boolean;
  /** Sin WhatsApp en el encabezado de computadora: la prenda ya tiene el suyo (CA-29). */
  sinWhatsApp?: boolean;
}

/**
 * El marco de las pantallas públicas: arriba el logo, que lleva al inicio y se va al deslizar, y abajo la barra
 * con Inicio, Catálogo, Buscar y WhatsApp (CA-14 a CA-17 del rediseño visual). Sin pie de página. Desde 1024 px no
 * hay barra: los mismos cuatro van en el encabezado, a los lados del logo (CA-29).
 *
 * Es una ruta padre, como la del panel, así lo público y el admin no se mezclan.
 */
@Component({
  selector: 'app-catalogo-layout',
  imports: [Barra, Icono, Logo, NgTemplateOutlet, RouterLink, RouterOutlet],
  template: `
    <div class="flex min-h-dvh flex-col">
      @if (datos().cinta) {
        <p
          class="bg-tinta px-3 py-1.75 text-center text-sm leading-5 text-blanco lg:py-2 lg:text-[0.9375rem]"
        >
          Envíos a todo el país. Comprás por WhatsApp
        </p>
      }

      <header class="px-3 pt-2.5 pb-3 text-center lg:flex lg:items-center lg:px-10 lg:py-3.5">
        <nav aria-label="Principal" class="hidden flex-1 gap-7 lg:flex">
          @for (destino of pantallas; track destino.texto) {
            <ng-container
              [ngTemplateOutlet]="link"
              [ngTemplateOutletContext]="{ $implicit: destino }"
            />
          }
        </nav>
        <a routerLink="/" aria-label="Blest, ir al inicio" class="inline-block">
          <app-logo tamanio="mediano" />
        </a>
        <div class="hidden flex-1 justify-end gap-7 lg:flex">
          @for (destino of atajosDelEncabezado(); track destino.texto) {
            <ng-container
              [ngTemplateOutlet]="link"
              [ngTemplateOutletContext]="{ $implicit: destino }"
            />
          }
        </div>
      </header>

      <!-- Sin márgenes: las fotos llegan a los bordes, y cada pantalla pone los de su texto -->
      <main class="flex-1">
        <router-outlet />
      </main>

      @if (!accionesFijas.hay()) {
        <app-barra class="lg:hidden" etiqueta="Principal" [destinos]="destinos" />
      }
    </div>

    <ng-template #link let-destino>
      @if (destino.enlace) {
        <a [href]="destino.enlace" target="_blank" rel="noopener noreferrer" [class]="clasesLink">
          <app-icono [nombre]="destino.icono" [tamanio]="22" />
          <span>{{ destino.texto }}<span class="sr-only"> (se abre WhatsApp)</span></span>
        </a>
      } @else {
        <a
          [routerLink]="destino.ruta"
          [queryParamsHandling]="destino.conservarFiltros ? 'preserve' : null"
          [attr.aria-current]="esActual(destino) ? 'page' : null"
          [class]="clasesLink"
          (click)="tocar($event, destino)"
        >
          @if (destino.icono === 'buscar') {
            <app-icono nombre="buscar" [tamanio]="22" />
          }
          {{ destino.texto }}
        </a>
      }
    </ng-template>
  `,
})
export class Layout {
  private readonly buscador = inject(Buscador);
  protected readonly accionesFijas = inject(AccionesFijas);
  protected readonly datos = datosDeLaPantalla<MarcoCatalogo>();

  protected readonly esActual = detectorDeDestino();
  protected readonly tocar = tocarDestino;

  protected readonly pantallas: DestinoBarra[] = [
    { texto: 'Inicio', icono: 'inicio', ruta: '/', exacta: true },
    { texto: 'Catálogo', icono: 'percha', ruta: '/prendas' },
  ];
  private readonly atajos: DestinoBarra[] = [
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
  protected readonly destinos = [...this.pantallas, ...this.atajos];
  protected readonly atajosDelEncabezado = computed(() =>
    this.datos().sinWhatsApp ? this.atajos.filter((a) => !a.enlace) : this.atajos,
  );

  protected readonly clasesLink =
    'flex min-h-11 min-w-11 items-center gap-2 text-[1.0625rem] underline-offset-6 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline aria-[current=page]:decoration-marca aria-[current=page]:decoration-2';
}

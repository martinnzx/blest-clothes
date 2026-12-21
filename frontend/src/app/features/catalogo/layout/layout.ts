import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Boton } from '../../../shared/ui/boton';
import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';

/**
 * El marco de las pantallas públicas: la grilla y el detalle (feature 003).
 * El encabezado con el logo ya lo pone el shell de la app (app.html); acá se centra el contenido,
 * se le da un ancho máximo para las pantallas grandes y se muestra el pie con el link general de
 * WhatsApp (CA-9). Es una ruta padre, como la del panel, así lo público y el admin no se mezclan.
 */
@Component({
  selector: 'app-catalogo-layout',
  imports: [Boton, RouterOutlet],
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <router-outlet />
      <footer class="mt-10 border-t border-borde pt-4 text-center">
        <a
          appBoton
          variante="texto"
          [href]="enlaceGeneral"
          target="_blank"
          rel="noopener noreferrer"
        >
          Escribinos por WhatsApp<span class="sr-only"> (se abre WhatsApp)</span>
        </a>
      </footer>
    </div>
  `,
})
export class Layout {
  protected readonly enlaceGeneral = linkWhatsApp(MENSAJE_GENERAL);
}

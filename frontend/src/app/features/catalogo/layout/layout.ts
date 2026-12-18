import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * El marco de las pantallas públicas: la grilla y el detalle (feature 003).
 * El encabezado con el logo ya lo pone el shell de la app (app.html); acá solo se centra el
 * contenido y se le da un ancho máximo para las pantallas grandes. Es una ruta padre, como la
 * del panel, así lo público y el admin no se mezclan.
 */
@Component({
  selector: 'app-catalogo-layout',
  imports: [RouterOutlet],
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <router-outlet />
    </div>
  `,
})
export class Layout {}

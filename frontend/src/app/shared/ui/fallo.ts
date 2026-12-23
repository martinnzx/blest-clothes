import { Component, output } from '@angular/core';

import { Boton } from './boton';

/**
 * Lo que se ve cuando una pantalla del panel no pudo cargar sus datos: qué pasó y "Reintentar" (CA-58 del rediseño
 * visual). El lector de pantalla lo anuncia solo.
 *
 *   <app-fallo (reintentar)="cargar()">No pudimos cargar las ventas. Revisá la conexión y probá de nuevo.</app-fallo>
 */
@Component({
  selector: 'app-fallo',
  imports: [Boton],
  template: `
    <div role="alert" class="flex flex-col items-center gap-4 px-4 py-10 text-center">
      <p class="text-[1.0625rem] leading-6.25 text-tinta-suave"><ng-content /></p>
      <button appBoton variante="secundario" type="button" (click)="reintentar.emit()">
        Reintentar
      </button>
    </div>
  `,
  host: { class: 'block' },
})
export class Fallo {
  readonly reintentar = output<void>();
}

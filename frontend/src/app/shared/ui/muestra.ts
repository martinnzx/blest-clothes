import { Directive } from '@angular/core';

/**
 * El selector de la muestra de un color, del mismo alto que un campo (appEntrada), para ponerlo al lado del nombre.
 *
 *   <input appMuestra type="color" aria-label="Muestra del color nuevo" [value]="hex()" (input)="..." />
 */
@Directive({
  selector: 'input[type=color][appMuestra]',
  host: {
    class:
      'h-12.5 w-14 shrink-0 cursor-pointer rounded-[0.625rem] border border-borde-fuerte bg-superficie p-1',
  },
})
export class Muestra {}

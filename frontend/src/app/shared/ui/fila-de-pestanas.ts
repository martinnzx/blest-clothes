import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * Una fila de pestañas que se desliza de costado, con la línea de abajo. La elegida queda siempre a la vista: al
 * recargar puede ser una de las que no entran. Recibe cuál es la elegida, solo para enterarse de que cambió.
 *
 *   <div role="group" aria-label="Período" [appFilaDePestanas]="periodo()">
 *     <button appPestana ...>Hoy</button> ...
 *   </div>
 */
@Directive({
  selector: '[appFilaDePestanas]',
  // relative: para medir dónde está la elegida
  host: {
    class:
      'relative flex gap-5.5 overflow-x-auto scroll-smooth border-b border-borde px-3 [scrollbar-width:none]',
  },
})
export class FilaDePestanas {
  readonly appFilaDePestanas = input.required<unknown>();

  constructor() {
    const fila = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      this.appFilaDePestanas();
      const elegida = fila.querySelector<HTMLElement>(
        '[aria-pressed="true"], [aria-current="page"]',
      );
      if (elegida) {
        fila.scrollLeft = elegida.offsetLeft - (fila.clientWidth - elegida.offsetWidth) / 2;
      }
    });
  }
}

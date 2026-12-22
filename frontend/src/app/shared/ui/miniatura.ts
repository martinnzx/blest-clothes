import { Component, input } from '@angular/core';

/**
 * Foto cuadrada de 80×80 px de una prenda, o un recuadro "Sin foto" si no tiene portada.
 * Con width y height fijos para que la página no salte mientras descarga (constitution §7).
 */
@Component({
  selector: 'app-miniatura',
  host: { class: 'block shrink-0' },
  template: `
    @if (url(); as src) {
      <img
        [src]="src"
        alt=""
        width="80"
        height="80"
        loading="lazy"
        class="size-20 rounded-md bg-fondo object-cover"
      />
    } @else {
      <div
        class="flex size-20 items-center justify-center rounded-md bg-fondo text-xs text-tinta-tenue"
      >
        Sin foto
      </div>
    }
  `,
})
export class Miniatura {
  readonly url = input.required<string | null>();
}

import { Component, computed, input } from '@angular/core';

/**
 * chica: 72×90 (listas cortas, como las más vendidas). grande: 104×130 (la lista de prendas, una venta).
 * completa: todo el ancho del lugar donde está, en 3:4, como en el catálogo ("Para reponer").
 */
export type TamanioMiniatura = 'chica' | 'grande' | 'completa';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/AGENTS.md)
const MEDIDAS: Record<TamanioMiniatura, { ancho: number; alto: number; clases: string }> = {
  chica: { ancho: 72, alto: 90, clases: 'h-22.5 w-18' },
  grande: { ancho: 104, alto: 130, clases: 'h-32.5 w-26' },
  completa: { ancho: 300, alto: 400, clases: 'aspect-3/4 w-full' },
};

/**
 * La foto vertical de una prenda en el panel, o un lugar neutro del mismo tamaño si no tiene (CA-4).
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
        [attr.width]="medida().ancho"
        [attr.height]="medida().alto"
        loading="lazy"
        class="bg-borde/50 object-cover"
        [class]="medida().clases"
      />
    } @else {
      <div
        class="flex items-center justify-center bg-borde/50 text-sm text-tinta-tenue"
        [class]="medida().clases"
      >
        Sin foto
      </div>
    }
  `,
})
export class Miniatura {
  readonly url = input.required<string | null>();
  readonly tamanio = input<TamanioMiniatura>('chica');

  protected readonly medida = computed(() => MEDIDAS[this.tamanio()]);
}

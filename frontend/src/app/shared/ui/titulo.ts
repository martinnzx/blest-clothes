import { Directive, computed, input } from '@angular/core';

/** pantalla: el título de una pantalla del panel, 36 px. seccion: el de una parte de ella, 30 px. */
export type TamanioTitulo = 'pantalla' | 'seccion';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/AGENTS.md)
const TAMANIOS: Record<TamanioTitulo, string> = {
  pantalla: 'font-serif text-4xl leading-11 font-medium italic',
  seccion: 'font-serif text-[1.875rem] leading-9.5 font-medium italic',
};

/**
 * Los títulos del panel, en Bodoni cursiva (CA-1 del rediseño visual). Va como atributo sobre el h1 o el h2:
 * el nivel lo decide la pantalla y el tamaño, este input. Los del catálogo son más grandes y llevan sus clases.
 *
 *   <h1 appTitulo>Prendas</h1>
 *   <h2 appTitulo="seccion">Para reponer</h2>
 */
@Directive({
  selector: 'h1[appTitulo], h2[appTitulo]',
  host: { '[class]': 'clases()' },
})
export class Titulo {
  readonly appTitulo = input<TamanioTitulo | ''>('');

  protected readonly clases = computed(() => TAMANIOS[this.appTitulo() || 'pantalla']);
}

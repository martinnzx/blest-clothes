import { Component, computed, input } from '@angular/core';

/** chico: el encabezado del panel. mediano: el del catálogo. grande: el del catálogo en computadora. portada: el login. */
export type TamanioLogo = 'chico' | 'mediano' | 'grande' | 'portada';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/AGENTS.md)
const TAMANIOS: Record<TamanioLogo, string> = {
  chico: 'inline-block font-logo text-[2rem] leading-11 text-tinta',
  mediano: 'inline-block font-logo text-[2.375rem] leading-11 text-tinta',
  grande: 'inline-block font-logo text-[2.875rem] leading-13 text-tinta',
  portada: 'inline-block font-logo text-[4.75rem] leading-21 text-tinta',
};

/**
 * El logo de Blest: "BLEST" en Gloock, la única pieza de la app que usa esa letra (CA-1 del rediseño visual).
 *
 * Es texto, no una imagen: se ve nítido en cualquier pantalla y cambia solo si cambia la fuente.
 * El lector de pantalla lee "Blest Clothes", no las letras sueltas en mayúscula.
 */
@Component({
  selector: 'app-logo',
  template: `<span aria-hidden="true">BLEST</span><span class="sr-only">Blest Clothes</span>`,
  host: { '[class]': 'clases()' },
})
export class Logo {
  readonly tamanio = input<TamanioLogo>('chico');

  protected readonly clases = computed(() => TAMANIOS[this.tamanio()]);
}

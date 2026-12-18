import { Component, computed, input } from '@angular/core';

/** Tamaños del logo: chico para la cabecera, grande para el login o una portada. */
export type TamanioLogo = 'chico' | 'grande';

/**
 * El wordmark provisorio de Blest: "BLEST" en Bodoni Moda con las letras espaciadas
 * (identidad visual "Bordó satinado", MEMORY.md 2026-12-17).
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

  // Las clases van escritas enteras para que Tailwind las encuentre (frontend/CLAUDE.md)
  protected readonly clases = computed(() =>
    this.tamanio() === 'grande'
      ? 'inline-block font-serif text-5xl leading-none font-semibold tracking-[0.16em] text-tinta'
      : 'inline-block font-serif text-[1.75rem] leading-none font-semibold tracking-[0.16em] text-tinta',
  );
}

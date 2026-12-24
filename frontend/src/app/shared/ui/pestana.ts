import { Directive, ElementRef, computed, inject, input } from '@angular/core';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/AGENTS.md)
const BASE =
  'inline-flex min-h-11.5 min-w-11 shrink-0 items-center justify-center border-b-2 text-[1.0625rem] whitespace-nowrap transition-colors';
const ELEGIDA = 'border-marca font-semibold text-marca';
const SIN_ELEGIR = 'border-transparent text-tinta-suave hover:text-tinta';
// Una debajo de otra, la línea de abajo parecería separar renglones: se subraya el texto
const EN_COLUMNA = 'lg:justify-start lg:border-0 lg:underline-offset-6';
const ELEGIDA_EN_COLUMNA = 'lg:underline lg:decoration-2';

/**
 * Una pestaña: texto subrayado en bordó cuando está elegida (categorías del catálogo, períodos, Listas).
 * Va como atributo sobre el elemento nativo, y avisa cuál está elegida según lo que es:
 * un <button> filtra en la misma pantalla (aria-pressed) y un <a> lleva a otra (aria-current="page").
 *
 *   <button appPestana type="button" [seleccionada]="categoria() === 3" (click)="elegir(3)">Tops</button>
 *   <a appPestana routerLink="/admin/listas/talles" [seleccionada]="activa()">Talles</a>
 */
@Directive({
  selector: 'button[appPestana], a[appPestana]',
  host: {
    '[class]': 'clases()',
    '[attr.aria-pressed]': 'esLink ? null : seleccionada()',
    '[attr.aria-current]': 'esLink && seleccionada() ? "page" : null',
  },
})
export class Pestana {
  readonly seleccionada = input(false);
  /** Desde 1024 px van una debajo de otra (las categorías del catálogo). */
  readonly enColumna = input(false);

  protected readonly esLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';

  protected readonly clases = computed(
    () =>
      `${BASE} ${this.seleccionada() ? ELEGIDA : SIN_ELEGIR}` +
      (this.enColumna() ? ` ${EN_COLUMNA} ${this.seleccionada() ? ELEGIDA_EN_COLUMNA : ''}` : ''),
  );
}

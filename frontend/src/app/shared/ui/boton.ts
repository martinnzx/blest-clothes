import { Directive, computed, input } from '@angular/core';

/**
 * principal: la acción más importante de la pantalla (una sola). peligro: borrar.
 * texto: una acción menor, como "Volver". icono: un botón de 44 px con un símbolo (↑ ↓); lleva aria-label.
 * icono-peligro: lo mismo para borrar (✕).
 */
export type VarianteBoton =
  'principal' | 'secundario' | 'peligro' | 'texto' | 'icono' | 'icono-peligro';
export type AnchoBoton = 'normal' | 'completo';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/CLAUDE.md)
const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
// El tamaño de letra y el padding van en cada variante, no en BASE: así ninguna pisa a otra clase del mismo tipo

const VARIANTES: Record<VarianteBoton, string> = {
  principal: 'bg-marca px-5 text-base text-blanco hover:bg-marca-oscura active:bg-marca-oscura',
  secundario:
    'border border-borde-fuerte bg-superficie px-5 text-base text-tinta hover:bg-fondo active:bg-marca-suave',
  peligro:
    'border border-error bg-superficie px-5 text-base text-error hover:bg-error-suave active:bg-error-suave',
  texto: 'px-3 text-base text-marca underline-offset-4 hover:underline',
  icono:
    'min-w-11 border border-borde-fuerte bg-superficie text-lg text-tinta hover:bg-fondo active:bg-marca-suave',
  'icono-peligro':
    'min-w-11 border border-error bg-superficie text-lg text-error hover:bg-error-suave active:bg-error-suave',
};

/**
 * Los botones de Blest. Se pone como atributo sobre el elemento nativo (<button appBoton> o <a appBoton>),
 * no lo envuelve: sigue siendo un botón o un enlace de verdad, con su teclado, type, disabled y routerLink.
 * Todos miden 44 px de alto como mínimo (constitution §7).
 *
 *   <button appBoton type="submit">Guardar</button>
 *   <button appBoton variante="peligro" (click)="borrar()">Borrar prenda</button>
 *   <a appBoton variante="texto" routerLink="/admin/prendas">← Volver a Prendas</a>
 */
@Directive({
  selector: 'button[appBoton], a[appBoton]',
  host: { '[class]': 'clases()' },
})
export class Boton {
  readonly variante = input<VarianteBoton>('principal');
  readonly ancho = input<AnchoBoton>('normal');

  protected readonly clases = computed(
    () => `${BASE} ${VARIANTES[this.variante()]}${this.ancho() === 'completo' ? ' w-full' : ''}`,
  );
}

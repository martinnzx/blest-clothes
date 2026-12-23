import { Directive, computed, input } from '@angular/core';

/**
 * principal: la acción más importante de la pantalla (una sola). peligro: borrar o reintentar.
 * peligro-lleno: el botón que confirma un borrado, en una hoja.
 * texto: una acción menor, como "Limpiar". icono: un botón de 44 px, sin borde, con un ícono; lleva aria-label.
 * icono-peligro: lo mismo para borrar.
 */
export type VarianteBoton =
  'principal' | 'secundario' | 'peligro' | 'peligro-lleno' | 'texto' | 'icono' | 'icono-peligro';
export type AnchoBoton = 'normal' | 'completo';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/AGENTS.md)
const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
// El alto y la letra dependen del ancho, y el padding, de la variante: así ninguna clase pisa a otra del mismo tipo
const ANCHOS: Record<AnchoBoton, string> = {
  normal: 'min-h-11 text-base',
  completo: 'min-h-13 w-full text-lg',
};

const VARIANTES: Record<VarianteBoton, string> = {
  principal: 'bg-marca px-4 text-blanco hover:bg-marca-oscura active:bg-marca-oscura',
  secundario: 'border border-marca px-4 text-marca hover:bg-borde/50 active:bg-borde/50',
  peligro: 'border border-error px-4 text-error hover:bg-error-suave active:bg-error-suave',
  'peligro-lleno': 'bg-error px-4 text-blanco hover:bg-error/90 active:bg-error/90',
  texto: 'px-3 text-marca underline underline-offset-4 hover:text-marca-oscura',
  icono: 'min-w-11 text-tinta hover:bg-borde/50 active:bg-borde/50',
  'icono-peligro':
    'min-w-11 text-tinta-tenue hover:bg-error-suave hover:text-error active:bg-error-suave',
};

/**
 * Los botones de Blest. Se pone como atributo sobre el elemento nativo (<button appBoton> o <a appBoton>),
 * no lo envuelve: sigue siendo un botón o un enlace de verdad, con su teclado, type, disabled y routerLink.
 * Miden 44 px de alto como mínimo (constitution §7), y 52 los de ancho completo.
 *
 *   <button appBoton type="submit">Guardar</button>
 *   <button appBoton variante="peligro" (click)="borrar()">Borrar prenda</button>
 *   <a appBoton ancho="completo" routerLink="/prendas">Ver todo el catálogo</a>
 */
@Directive({
  selector: 'button[appBoton], a[appBoton]',
  host: { '[class]': 'clases()' },
})
export class Boton {
  readonly variante = input<VarianteBoton>('principal');
  readonly ancho = input<AnchoBoton>('normal');

  protected readonly clases = computed(
    () => `${BASE} ${ANCHOS[this.ancho()]} ${VARIANTES[this.variante()]}`,
  );
}

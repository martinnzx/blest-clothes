import { Directive, computed, input } from '@angular/core';

// Las clases van escritas enteras para que Tailwind las encuentre (frontend/CLAUDE.md)
const BASE =
  'inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors';
const ELEGIDO = 'border-marca bg-marca text-blanco';
const SIN_ELEGIR = 'border-borde-fuerte bg-superficie text-tinta active:bg-marca-suave';
// Sin stock (003): tachado, apagado y deshabilitado. El borde sigue visible para que se lea como opción.
const TACHADO = 'cursor-not-allowed border-borde bg-fondo text-tinta-tenue line-through';

/**
 * Un chip: un botón píldora que se elige o no (filtros del listado; en la 003, talles y colores).
 * Con [tachado]="true" se muestra tachado y deshabilitado: un talle sin stock (CA-18 de la 003).
 * Va como atributo sobre un <button> real, y avisa si está elegido con aria-pressed, para que el lector
 * de pantalla diga "presionado". 44 px de alto (constitution §7).
 *
 *   <button appChip type="button" [seleccionado]="filtro() === 'activas'" (click)="filtrar('activas')">Activas</button>
 */
@Directive({
  selector: 'button[appChip]',
  host: {
    '[class]': 'clases()',
    '[attr.aria-pressed]': 'seleccionado()',
    '[disabled]': 'tachado()',
  },
})
export class Chip {
  readonly seleccionado = input(false);
  readonly tachado = input(false);

  protected readonly clases = computed(
    () => `${BASE} ${this.tachado() ? TACHADO : this.seleccionado() ? ELEGIDO : SIN_ELEGIR}`,
  );
}

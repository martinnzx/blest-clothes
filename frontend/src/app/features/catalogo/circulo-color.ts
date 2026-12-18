import { Component, input } from '@angular/core';

/**
 * Un color para elegir: un círculo con su muestra (CA-7, CA-17). Lo usan el panel de filtros y el
 * detalle de la prenda.
 *
 * Va como atributo sobre un <button> real (como appChip), así se elige con el teclado y el lector de
 * pantalla dice su nombre y si está presionado. Mide 44 px (constitution §7).
 * Elegido: borde bordó y un tilde, no solo el color, para quien no distingue colores (CA-22).
 * Tachado: una línea cruzada y deshabilitado, cuando no hay stock (CA-18).
 *
 *   <button appCirculoColor type="button" nombre="Negro" muestra="#000000" [seleccionado]="..." (click)="...">
 */
@Component({
  selector: 'button[appCirculoColor]',
  host: {
    class:
      'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 bg-superficie disabled:cursor-not-allowed',
    '[class.border-marca]': 'seleccionado()',
    '[class.border-transparent]': '!seleccionado()',
    '[attr.aria-pressed]': 'seleccionado()',
    '[attr.aria-label]': 'etiqueta()',
    '[attr.title]': 'nombre()',
    '[disabled]': 'tachado()',
  },
  template: `
    <span
      aria-hidden="true"
      class="size-8 rounded-full border border-borde-fuerte"
      [class.opacity-40]="tachado()"
      [style.background-color]="muestra()"
    ></span>
    @if (tachado()) {
      <span aria-hidden="true" class="absolute h-0.5 w-10 rotate-45 rounded bg-tinta"></span>
    }
    @if (seleccionado()) {
      <span
        aria-hidden="true"
        class="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-marca text-xs text-blanco"
        >✓</span
      >
    }
  `,
})
export class CirculoColor {
  readonly nombre = input.required<string>();
  /** El hex del color. */
  readonly muestra = input.required<string>();
  readonly seleccionado = input(false);
  readonly tachado = input(false);

  protected etiqueta(): string {
    return this.tachado() ? `${this.nombre()} (sin stock)` : this.nombre();
  }
}

import { Component, input, output, signal, viewChild } from '@angular/core';

import { Boton } from '../../../shared/ui/boton';
import { Chip } from '../../../shared/ui/chip';
import { Hoja } from '../../../shared/ui/hoja';
import { ColorOpcion, Opcion } from '../catalogo-api';
import { CirculoColor } from '../circulo-color';

/** Lo que devuelve el panel al tocar "Ver prendas". */
export interface EleccionFiltros {
  talleIds: number[];
  colorIds: number[];
}

/**
 * El panel de talles y colores (CA-7, CA-8), en una hoja que sube desde abajo.
 *
 * Lo que se toca adentro es un borrador: recién "Ver prendas" lo manda a la grilla (y a la URL).
 * "Cerrar", Escape o tocar afuera lo descartan.
 */
@Component({
  selector: 'app-panel-filtros',
  imports: [Boton, Chip, CirculoColor, Hoja],
  template: `
    <app-hoja titulo="titulo-filtros">
      <div class="flex flex-col gap-6">
        <div class="flex items-center justify-between">
          <h2 id="titulo-filtros" class="font-serif text-[2.125rem] leading-10 font-medium italic">
            Filtros
          </h2>
          <button appBoton variante="texto" type="button" class="-mr-3" (click)="cerrar()">
            Cerrar
          </button>
        </div>

        @if (talles().length > 0) {
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2.5 text-[1.0625rem] font-semibold">Talle</legend>
            <div class="flex flex-wrap gap-2">
              @for (talle of talles(); track talle.id) {
                <button
                  appChip
                  type="button"
                  [seleccionado]="borradorTalles().includes(talle.id)"
                  (click)="alternarTalle(talle.id)"
                >
                  {{ talle.nombre }}
                </button>
              }
            </div>
          </fieldset>
        }

        @if (colores().length > 0) {
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2.5 text-[1.0625rem] font-semibold">Color</legend>
            <!-- -ml-2.5: el primer círculo queda alineado con el título, aunque su columna sea más ancha -->
            <div class="-ml-2.5 flex flex-wrap gap-x-1.5 gap-y-3">
              @for (color of colores(); track color.id) {
                <div
                  class="flex w-16 flex-col items-center gap-0.5 text-center text-sm leading-4.5"
                >
                  <button
                    appCirculoColor
                    type="button"
                    [nombre]="color.nombre"
                    [muestra]="color.muestra"
                    [seleccionado]="borradorColores().includes(color.id)"
                    (click)="alternarColor(color.id)"
                  ></button>
                  <span aria-hidden="true">{{ color.nombre }}</span>
                </div>
              }
            </div>
          </fieldset>
        }

        <div class="flex gap-2.5">
          <button
            appBoton
            variante="secundario"
            ancho="completo"
            type="button"
            class="flex-1"
            (click)="limpiar()"
          >
            Limpiar
          </button>
          <button appBoton ancho="completo" type="button" class="flex-2" (click)="confirmar()">
            Ver prendas
          </button>
        </div>
      </div>
    </app-hoja>
  `,
})
export class PanelFiltros {
  readonly talles = input.required<Opcion[]>();
  readonly colores = input.required<ColorOpcion[]>();
  /** Lo que ya está aplicado (lo que dice la URL). */
  readonly talleIds = input.required<number[]>();
  readonly colorIds = input.required<number[]>();
  readonly aplicar = output<EleccionFiltros>();

  private readonly hoja = viewChild.required(Hoja);
  protected readonly borradorTalles = signal<number[]>([]);
  protected readonly borradorColores = signal<number[]>([]);

  /** Abre el panel con lo que ya está aplicado. */
  abrir(): void {
    this.borradorTalles.set([...this.talleIds()]);
    this.borradorColores.set([...this.colorIds()]);
    this.hoja().abrir();
  }

  protected cerrar(): void {
    this.hoja().cerrar();
  }

  protected alternarTalle(id: number): void {
    this.borradorTalles.update((ids) => alternar(ids, id));
  }

  protected alternarColor(id: number): void {
    this.borradorColores.update((ids) => alternar(ids, id));
  }

  protected limpiar(): void {
    this.borradorTalles.set([]);
    this.borradorColores.set([]);
  }

  protected confirmar(): void {
    this.aplicar.emit({ talleIds: this.borradorTalles(), colorIds: this.borradorColores() });
    this.cerrar();
  }
}

function alternar(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

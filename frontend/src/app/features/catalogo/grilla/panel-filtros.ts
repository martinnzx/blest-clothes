import { Component, input, output, signal, viewChild } from '@angular/core';

import { Boton } from '../../../shared/ui/boton';
import { Hoja } from '../../../shared/ui/hoja';
import { ColorOpcion, Opcion } from '../catalogo-api';
import { EleccionFiltros, OpcionesFiltro, Toque, alternar } from './opciones-filtro';

const NADA: EleccionFiltros = { talleIds: [], colorIds: [] };

/**
 * El panel de talles y colores del celular (CA-7 y CA-8 de la 003), en una hoja que sube desde abajo.
 *
 * Lo que se toca adentro es un borrador: recién "Ver prendas" lo manda a la grilla (y a la URL).
 * "Cerrar", Escape o tocar afuera lo descartan.
 */
@Component({
  selector: 'app-panel-filtros',
  imports: [Boton, Hoja, OpcionesFiltro],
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

        <app-opciones-filtro
          [talles]="talles()"
          [colores]="colores()"
          [talleIds]="borrador().talleIds"
          [colorIds]="borrador().colorIds"
          (tocado)="tocar($event)"
        />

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
  protected readonly borrador = signal<EleccionFiltros>(NADA);

  /** Abre el panel con lo que ya está aplicado. */
  abrir(): void {
    this.borrador.set({ talleIds: this.talleIds(), colorIds: this.colorIds() });
    this.hoja().abrir();
  }

  protected cerrar(): void {
    this.hoja().cerrar();
  }

  protected tocar(toque: Toque): void {
    this.borrador.update((borrador) => alternar(borrador, toque));
  }

  protected limpiar(): void {
    this.borrador.set(NADA);
  }

  protected confirmar(): void {
    this.aplicar.emit(this.borrador());
    this.cerrar();
  }
}

import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';

import { Boton } from '../../../shared/ui/boton';
import { Chip } from '../../../shared/ui/chip';
import { ColorOpcion, Opcion } from '../catalogo-api';
import { CirculoColor } from '../circulo-color';

/** Lo que devuelve el panel al tocar "Aplicar". */
export interface EleccionFiltros {
  talleIds: number[];
  colorIds: number[];
}

/**
 * El panel de talles y colores (CA-7, CA-8): sube desde abajo, al alcance del pulgar.
 *
 * Es un <dialog> nativo abierto con showModal(): el navegador ya pone el fondo oscuro (::backdrop),
 * deja el foco adentro mientras está abierto, lo cierra con Escape y devuelve el foco al botón que
 * lo abrió. Sin librerías.
 *
 * Lo que se toca adentro es un borrador: recién "Aplicar" lo manda a la grilla (y a la URL). Cerrar
 * con ✕ o Escape lo descarta.
 */
@Component({
  selector: 'app-panel-filtros',
  imports: [Boton, Chip, CirculoColor],
  template: `
    <dialog
      #dialogo
      aria-labelledby="titulo-filtros"
      class="m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl bg-superficie text-tinta backdrop:bg-tinta/50 sm:m-auto sm:max-w-md sm:rounded-2xl"
    >
      <div class="flex flex-col gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div class="flex items-center justify-between">
          <h2 id="titulo-filtros" class="font-serif text-2xl font-medium">Filtros</h2>
          <button appBoton variante="icono" type="button" aria-label="Cerrar" (click)="cerrar()">
            ✕
          </button>
        </div>

        @if (talles().length > 0) {
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2 text-sm font-medium text-tinta-suave">Talle</legend>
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
            <legend class="mb-2 text-sm font-medium text-tinta-suave">Color</legend>
            <div class="flex flex-wrap gap-2">
              @for (color of colores(); track color.id) {
                <button
                  appCirculoColor
                  type="button"
                  [nombre]="color.nombre"
                  [muestra]="color.muestra"
                  [seleccionado]="borradorColores().includes(color.id)"
                  (click)="alternarColor(color.id)"
                ></button>
              }
            </div>
          </fieldset>
        }

        <div class="flex gap-2">
          <button appBoton variante="secundario" type="button" class="flex-1" (click)="limpiar()">
            Limpiar
          </button>
          <button appBoton type="button" class="flex-1" (click)="confirmar()">Aplicar</button>
        </div>
      </div>
    </dialog>
  `,
})
export class PanelFiltros {
  readonly talles = input.required<Opcion[]>();
  readonly colores = input.required<ColorOpcion[]>();
  /** Lo que ya está aplicado (lo que dice la URL). */
  readonly talleIds = input.required<number[]>();
  readonly colorIds = input.required<number[]>();
  readonly aplicar = output<EleccionFiltros>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly borradorTalles = signal<number[]>([]);
  protected readonly borradorColores = signal<number[]>([]);

  /** Abre el panel con lo que ya está aplicado. */
  abrir(): void {
    this.borradorTalles.set([...this.talleIds()]);
    this.borradorColores.set([...this.colorIds()]);
    this.dialogo().nativeElement.showModal();
  }

  protected cerrar(): void {
    this.dialogo().nativeElement.close();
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

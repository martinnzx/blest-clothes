import { Component, input, output } from '@angular/core';

import { Chip } from '../../../shared/ui/chip';
import { ColorOpcion, Opcion } from '../catalogo-api';
import { CirculoColor } from '../circulo-color';

/** Los talles y colores elegidos. */
export interface EleccionFiltros {
  talleIds: number[];
  colorIds: number[];
}

export interface Toque {
  lista: keyof EleccionFiltros;
  id: number;
}

/**
 * Los talles y los colores para filtrar (CA-7 y CA-8 de la 003). Los usan la hoja del celular y la columna de la
 * computadora (CA-30 del rediseño visual), con las mismas opciones.
 *
 * No guarda nada: recibe lo elegido y avisa qué se tocó. Quien lo usa lo combina con `alternar` sobre lo último que
 * tiene (así dos toques seguidos no se pisan): la hoja en un borrador, y la columna aplicándolo en el momento.
 */
@Component({
  selector: 'app-opciones-filtro',
  imports: [Chip, CirculoColor],
  template: `
    @if (talles().length > 0) {
      <fieldset>
        <legend class="mb-2.5 text-[1.0625rem] font-semibold">Talle</legend>
        <div class="flex flex-wrap gap-2">
          @for (talle of talles(); track talle.id) {
            <button
              appChip
              type="button"
              [seleccionado]="talleIds().includes(talle.id)"
              (click)="tocado.emit({ lista: 'talleIds', id: talle.id })"
            >
              {{ talle.nombre }}
            </button>
          }
        </div>
      </fieldset>
    }

    @if (colores().length > 0) {
      <fieldset>
        <legend class="mb-2.5 text-[1.0625rem] font-semibold">Color</legend>
        @if (enColumna()) {
          <div class="flex flex-col items-start">
            @for (color of colores(); track color.id) {
              @let elegido = colorIds().includes(color.id);
              <button
                type="button"
                class="flex min-h-11 items-center gap-2.5 text-left text-[1.0625rem] hover:underline hover:underline-offset-4"
                [class.font-semibold]="elegido"
                [attr.aria-pressed]="elegido"
                (click)="tocado.emit({ lista: 'colorIds', id: color.id })"
              >
                <span
                  aria-hidden="true"
                  class="flex size-8.5 shrink-0 items-center justify-center rounded-full border-2"
                  [class.border-marca]="elegido"
                  [class.border-transparent]="!elegido"
                >
                  <span
                    class="size-6 rounded-full border border-borde-fuerte"
                    [style.background-color]="color.muestra"
                  ></span>
                </span>
                {{ color.nombre }}
              </button>
            }
          </div>
        } @else {
          <!-- -ml-2.5: el primer círculo queda alineado con el título, aunque su columna sea más ancha -->
          <div class="-ml-2.5 flex flex-wrap gap-x-1.5 gap-y-3">
            @for (color of colores(); track color.id) {
              <div class="flex w-16 flex-col items-center gap-0.5 text-center text-sm leading-4.5">
                <button
                  appCirculoColor
                  type="button"
                  [nombre]="color.nombre"
                  [muestra]="color.muestra"
                  [seleccionado]="colorIds().includes(color.id)"
                  (click)="tocado.emit({ lista: 'colorIds', id: color.id })"
                ></button>
                <span aria-hidden="true">{{ color.nombre }}</span>
              </div>
            }
          </div>
        }
      </fieldset>
    }
  `,
  host: { class: 'flex flex-col gap-6' },
})
export class OpcionesFiltro {
  readonly talles = input.required<Opcion[]>();
  readonly colores = input.required<ColorOpcion[]>();
  readonly talleIds = input.required<number[]>();
  readonly colorIds = input.required<number[]>();
  /** Los colores uno debajo del otro, con el nombre al lado: para la columna de la computadora. */
  readonly enColumna = input(false);
  /** El talle o el color que se tocó, para ponerlo o sacarlo. */
  readonly tocado = output<Toque>();
}

/** Cómo queda la elección después de un toque. */
export function alternar(eleccion: EleccionFiltros, { lista, id }: Toque): EleccionFiltros {
  const ids = eleccion[lista];
  return {
    talleIds: eleccion.talleIds,
    colorIds: eleccion.colorIds,
    [lista]: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
  };
}

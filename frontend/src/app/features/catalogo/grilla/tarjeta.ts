import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { formatearPrecio } from '../../../shared/precio';
import { TarjetaCatalogo } from '../catalogo-api';
import { DESDE_UNA_TARJETA } from '../catalogo-estado';

/**
 * Una prenda en la grilla y en las recién llegadas (CA-1, CA-4 y CA-5 de la 003): la portada, el nombre y el
 * precio. Toda la tarjeta es un enlace al detalle, así se puede tocar en cualquier parte.
 *
 * La foto lleva width y height (proporción 3:4, la de las fotos de ropa) y loading="lazy": la grilla
 * no salta mientras cargan y las de más abajo se bajan recién al acercarse (constitution §7).
 */
@Component({
  selector: 'app-tarjeta',
  imports: [RouterLink],
  template: `
    <a [routerLink]="['/prendas', prenda().id]" [state]="desdeUnaTarjeta" class="group block">
      <div class="relative bg-borde/50">
        @if (prenda().portadaUrl) {
          <img
            [src]="prenda().portadaUrl"
            [alt]="prenda().nombre"
            width="300"
            height="400"
            loading="lazy"
            class="block aspect-3/4 w-full object-cover transition-opacity group-active:opacity-80"
          />
        } @else {
          <div class="aspect-3/4 w-full"></div>
        }
        @if (prenda().sinStock) {
          <span
            class="absolute bottom-2 left-2 rounded-full bg-marca px-2 py-0.75 text-[0.8125rem] leading-4.5 font-medium text-blanco"
          >
            Sin stock
          </span>
        }
      </div>
      <div class="flex flex-col gap-0.5 px-3 pt-2.5 pb-6.5">
        <p class="line-clamp-2 leading-5.25 group-hover:underline group-hover:underline-offset-4">
          {{ prenda().nombre }}
        </p>
        <p class="text-[1.0625rem] font-semibold">{{ precio() }}</p>
      </div>
    </a>
  `,
})
export class Tarjeta {
  readonly prenda = input.required<TarjetaCatalogo>();

  protected readonly desdeUnaTarjeta = DESDE_UNA_TARJETA;

  protected precio(): string {
    return formatearPrecio(this.prenda().precio);
  }
}

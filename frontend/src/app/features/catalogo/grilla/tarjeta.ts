import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { formatearPrecio } from '../../../shared/precio';
import { TarjetaCatalogo } from '../catalogo-api';

/**
 * Una prenda en la grilla (CA-1, CA-4, CA-5): la portada, el nombre y el precio. Toda la tarjeta es
 * un enlace al detalle, así se puede tocar en cualquier parte.
 *
 * La foto lleva width y height (proporción 3:4, la de las fotos de ropa) y loading="lazy": la grilla
 * no salta mientras cargan y las de más abajo se bajan recién al acercarse (constitution §7).
 */
@Component({
  selector: 'app-tarjeta',
  imports: [RouterLink],
  template: `
    <a [routerLink]="['/prendas', prenda().id]" class="group flex flex-col gap-2">
      <div class="relative overflow-hidden rounded-lg bg-marca-suave">
        @if (prenda().portadaUrl) {
          <img
            [src]="prenda().portadaUrl"
            [alt]="prenda().nombre"
            width="300"
            height="400"
            loading="lazy"
            class="aspect-[3/4] w-full object-cover transition-opacity group-active:opacity-80"
            [class.opacity-60]="prenda().sinStock"
          />
        } @else {
          <div class="aspect-[3/4] w-full"></div>
        }
        @if (prenda().sinStock) {
          <span
            class="absolute top-2 left-2 rounded-full bg-superficie px-2 py-0.5 text-xs font-medium text-tinta"
          >
            Sin stock
          </span>
        }
      </div>
      <div class="flex flex-col gap-0.5 px-0.5">
        <p class="line-clamp-2 text-sm text-tinta">{{ prenda().nombre }}</p>
        <p class="font-medium text-tinta">{{ precio() }}</p>
      </div>
    </a>
  `,
})
export class Tarjeta {
  readonly prenda = input.required<TarjetaCatalogo>();

  protected precio(): string {
    return formatearPrecio(this.prenda().precio);
  }
}

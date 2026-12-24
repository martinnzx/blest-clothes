import { Component, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IsActiveMatchOptions, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';

import { Icono, NombreIcono } from './icono';
import { Teclado } from './teclado';

/** Un destino de la barra: una pantalla de la app (ruta) o un link de afuera (enlace). */
export interface DestinoBarra {
  texto: string;
  icono: NombreIcono;
  ruta?: string;
  /** Se marca solo en esa ruta, no en las de adentro: para los inicios, que son el prefijo de todas. */
  exacta?: boolean;
  /** false: nunca queda marcado, aunque se esté en esa ruta. */
  marcar?: boolean;
  /** Deja los filtros de la URL como están. */
  conservarFiltros?: boolean;
  /** Algo más que hacer al tocarlo, además de ir. */
  alTocar?: () => void;
  /** Se abre en otra pestaña (WhatsApp). */
  enlace?: string;
}

// Los parámetros de la URL (filtros, período) no cambian en qué pantalla se está
const EN_LA_RUTA: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};
const ADENTRO: IsActiveMatchOptions = { ...EN_LA_RUTA, paths: 'subset' };

/** Devuelve cómo saber si un destino es la pantalla que se está viendo. Se llama en un campo del componente. */
export function detectorDeDestino(): (destino: DestinoBarra) => boolean {
  const router = inject(Router);
  const url = toSignal(
    router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => router.url),
    ),
    { initialValue: router.url },
  );
  return (destino) => {
    url(); // isActive no es una signal: leer la URL hace que se vuelva a preguntar al navegar
    return (
      destino.ruta !== undefined &&
      destino.marcar !== false &&
      router.isActive(destino.ruta, destino.exacta ? EN_LA_RUTA : ADENTRO)
    );
  };
}

/** Con Ctrl, Cmd o Mayúscula se abre en otra pestaña: en esta no pasa nada. */
export function tocarDestino(evento: MouseEvent, destino: DestinoBarra): void {
  if (!evento.ctrlKey && !evento.metaKey && !evento.shiftKey) destino.alTocar?.();
}

/**
 * La barra fija de abajo, casi negra, con cuatro destinos al alcance del pulgar (CA-14 y CA-33 del rediseño visual).
 * La usan el catálogo y el panel, cada uno con los suyos.
 *
 * El destino actual lleva aria-current="page", y de ahí sale también su estilo. El host reserva el lugar de la
 * barra, para que no tape el final de la pantalla, y las dos medidas respetan la zona segura de los iPhone.
 * Con el teclado abierto se esconde (Teclado).
 */
@Component({
  selector: 'app-barra',
  imports: [Icono, RouterLink],
  template: `
    <nav
      [attr.aria-label]="etiqueta()"
      [class.hidden]="teclado.abierto()"
      class="fixed inset-x-0 bottom-0 z-20 bg-tinta px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <ul class="mx-auto grid max-w-2xl grid-cols-4">
        @for (destino of destinos(); track destino.texto) {
          <li>
            @if (destino.enlace) {
              <a [href]="destino.enlace" target="_blank" rel="noopener noreferrer" [class]="clases">
                <app-icono [nombre]="destino.icono" />
                <span>{{ destino.texto }}<span class="sr-only"> (se abre WhatsApp)</span></span>
              </a>
            } @else {
              @let actual = esActual(destino);
              <a
                [routerLink]="destino.ruta"
                [queryParamsHandling]="destino.conservarFiltros ? 'preserve' : null"
                [attr.aria-current]="actual ? 'page' : null"
                [class]="clases"
                (click)="tocar($event, destino)"
              >
                <app-icono [nombre]="destino.icono" [grueso]="actual" />
                {{ destino.texto }}
              </a>
            }
          </li>
        }
      </ul>
    </nav>
  `,
  host: { class: 'block h-[calc(3.625rem+max(0.5rem,env(safe-area-inset-bottom)))] shrink-0' },
})
export class Barra {
  readonly destinos = input.required<DestinoBarra[]>();
  /** El nombre de la barra para el lector de pantalla. */
  readonly etiqueta = input.required<string>();

  protected readonly teclado = inject(Teclado);
  protected readonly esActual = detectorDeDestino();
  protected readonly tocar = tocarDestino;

  protected readonly clases =
    'flex min-h-14.5 flex-col items-center justify-center gap-0.75 text-sm leading-4.5 text-blanco focus-visible:-outline-offset-4 focus-visible:outline-blanco aria-[current=page]:font-semibold aria-[current=page]:shadow-[inset_0_3px_0_var(--color-blanco)]';
}

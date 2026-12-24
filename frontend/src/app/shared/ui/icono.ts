import { Component, computed, input } from '@angular/core';

interface Dibujo {
  readonly trazos: readonly string[];
  /** Cada círculo es [cx, cy, r]. */
  readonly circulos?: readonly (readonly [number, number, number])[];
}

/**
 * Los íconos del diseño (el lienzo del rediseño visual), dibujados en una grilla de 24×24.
 * Son pocos y propios: por eso no hay una librería de íconos (plan del rediseño visual).
 */
const DIBUJOS = {
  inicio: { trazos: ['M4 11l8-7 8 7v9h-5v-6H9v6H4z'] },
  percha: {
    trazos: [
      'M12 9.5V8.2a2.1 2.1 0 1 0-2.1-2.1',
      'M12 9.5l9 6.3c.9.7.5 2.2-.7 2.2H3.7c-1.2 0-1.6-1.5-.7-2.2z',
    ],
  },
  buscar: { trazos: ['M16.5 16.5L21 21'], circulos: [[11, 11, 7]] },
  whatsapp: {
    trazos: [
      'M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9l-5.05.9',
      'M9 10a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1',
    ],
  },
  bolsa: { trazos: ['M5.5 8.5h13l1 11.5h-15z', 'M8.8 11V7.2a3.2 3.2 0 0 1 6.4 0V11'] },
  etiqueta: { trazos: ['M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5z'], circulos: [[8.3, 8.3, 1.3]] },
  salir: { trazos: ['M13 4H5v16h8', 'M10 12h10', 'M16.5 8.5L20 12l-3.5 3.5'] },
  filtros: {
    trazos: ['M4 7h10M18 7h2M4 17h2M10 17h10'],
    circulos: [
      [16, 7, 2],
      [8, 17, 2],
    ],
  },
  izquierda: { trazos: ['M15 5l-7 7 7 7'] },
  derecha: { trazos: ['M9 5l7 7-7 7'] },
  arriba: { trazos: ['M6 15l6-6 6 6'] },
  abajo: { trazos: ['M6 9l6 6 6-6'] },
  mas: { trazos: ['M12 5v14M5 12h14'] },
  menos: { trazos: ['M5 12h14'] },
  editar: {
    trazos: [
      'M4.5 19.5l1-4.2L16 4.8a1.6 1.6 0 0 1 2.3 0l1 1a1.6 1.6 0 0 1 0 2.2L8.7 18.5z',
      'M14.2 6.6l3.2 3.2',
    ],
  },
  borrar: {
    trazos: ['M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.2 10.8v5.6M13.8 10.8v5.6'],
  },
  camara: { trazos: ['M3.5 7.5h4L9.3 5h5.4l1.8 2.5h4V19h-17z'], circulos: [[12, 13, 3.4]] },
} as const satisfies Record<string, Dibujo>;

export type NombreIcono = keyof typeof DIBUJOS;

/**
 * Un ícono del diseño, por nombre. Toma el color del texto que lo rodea (currentColor).
 *
 * Siempre es decorativo (aria-hidden): el nombre lo pone el texto de al lado o, si el botón es solo un
 * ícono, su aria-label.
 *
 *   <a routerLink="/"><app-icono nombre="inicio" />Inicio</a>
 *   <button appBoton variante="icono" aria-label="Salir"><app-icono nombre="salir" /></button>
 */
@Component({
  selector: 'app-icono',
  template: `
    <svg
      class="block"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.width]="tamanio()"
      [attr.height]="tamanio()"
      [attr.stroke-width]="grueso() ? 2 : 1.5"
    >
      @for (circulo of dibujo().circulos; track $index) {
        <circle [attr.cx]="circulo[0]" [attr.cy]="circulo[1]" [attr.r]="circulo[2]" />
      }
      @for (trazo of dibujo().trazos; track trazo) {
        <path [attr.d]="trazo" />
      }
    </svg>
  `,
  host: { class: 'block shrink-0', 'aria-hidden': 'true' },
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  /** El lado, en px. */
  readonly tamanio = input(24);
  /** El trazo más grueso marca el destino activo de la barra. */
  readonly grueso = input(false);

  protected readonly dibujo = computed<Dibujo>(() => DIBUJOS[this.nombre()]);
}

import { Component, input, output } from '@angular/core';

import { Icono } from './icono';

/**
 * Un número con − y + a los costados, para cambiarlo con el pulgar: el stock y las cantidades de una venta (CA-45 del
 * rediseño visual). No guarda nada: avisa cada toque, y la pantalla decide.
 *
 * Con campo, el número también se puede escribir: ese texto es el nombre del input para el lector de pantalla. Sin él,
 * es solo un número.
 *
 *   <app-contador de="S negro" campo="Stock de S negro" [valor]="stock()" [sinMenos]="stock() === '0'"
 *     (paso)="sumar($event)" (escrito)="escribir($event)" (dejado)="guardar()" />
 */
@Component({
  selector: 'app-contador',
  imports: [Icono],
  template: `
    <button
      type="button"
      [attr.aria-label]="'Restar uno, ' + de()"
      [disabled]="sinMenos() || quieto()"
      [class]="boton"
      (click)="paso.emit(-1)"
    >
      <app-icono nombre="menos" [tamanio]="18" />
    </button>
    @if (campo(); as nombre) {
      <!-- inputmode=numeric: el celular abre el teclado de números (RN-9 de la 002) -->
      <input
        type="text"
        inputmode="numeric"
        autocomplete="off"
        maxlength="9"
        class="h-11 w-11.5 rounded bg-transparent text-center text-lg font-semibold disabled:opacity-50 aria-invalid:text-error"
        [attr.aria-label]="nombre"
        [attr.aria-invalid]="invalido() || null"
        [disabled]="quieto()"
        [value]="valor()"
        (input)="escribir($event)"
        (change)="dejado.emit()"
        (blur)="dejado.emit()"
      />
    } @else {
      <span class="min-w-7 text-center text-lg font-semibold">{{ valor() }}</span>
    }
    <button
      type="button"
      [attr.aria-label]="'Sumar uno, ' + de()"
      [disabled]="sinMas() || quieto()"
      [class]="boton"
      (click)="paso.emit(1)"
    >
      <app-icono nombre="mas" [tamanio]="18" />
    </button>
  `,
  host: {
    class: 'inline-flex h-11.5 shrink-0 items-center rounded-full border border-borde-fuerte',
  },
})
export class Contador {
  readonly valor = input.required<string | number>();
  /** De qué es el número: "S negro". Completa el nombre de los botones. */
  readonly de = input.required<string>();
  readonly campo = input<string | null>(null);
  readonly invalido = input(false);
  readonly sinMenos = input(false);
  readonly sinMas = input(false);
  /** No se puede cambiar por un momento. */
  readonly quieto = input(false);

  readonly paso = output<-1 | 1>();
  readonly escrito = output<string>();
  /** Terminó de escribir: salió del campo o tocó Enter. Puede avisar dos veces por lo mismo. */
  readonly dejado = output<void>();

  // touch-manipulation: varios toques seguidos en + no hacen zoom en el celular
  protected readonly boton =
    'flex size-11 touch-manipulation items-center justify-center rounded-full active:bg-borde/50 disabled:opacity-30';

  protected escribir(evento: Event): void {
    this.escrito.emit((evento.target as HTMLInputElement).value);
  }
}

import { Component, DestroyRef, Service, computed, inject, input, signal } from '@angular/core';

import { Teclado } from './teclado';

/** Cuántas acciones fijas hay en pantalla. Los marcos sacan su barra mientras haya alguna. */
@Service()
export class AccionesFijas {
  private readonly cantidad = signal(0);
  readonly hay = computed(() => this.cantidad() > 0);

  /** Suma una y devuelve cómo sacarla. Es una cuenta y no un sí o no: al cambiar de pantalla se pueden cruzar dos. */
  sumar(): () => void {
    this.cantidad.update((n) => n + 1);
    return () => this.cantidad.update((n) => n - 1);
  }
}

/**
 * El botón principal de una pantalla, fijo abajo en lugar de la barra (CA-25 y CA-35 del rediseño visual):
 * consultar por WhatsApp, confirmar una venta, crear una prenda.
 *
 * La pantalla lo dibuja donde le queda cómodo (adentro de su formulario, por ejemplo) y, mientras existe, el marco
 * saca la barra. La saca y no la tapa: tapada, con el teclado se llegaría a botones que no se ven.
 * El host reserva el lugar, para que no tape el final: conviene ponerlo último.
 *
 * Con el teclado abierto se esconde (Teclado): vuelve al cerrarlo.
 * Con soloEnCelular, desde 1024 px deja de estar fija y queda en el lugar donde se la dibujó.
 *
 *   <app-accion-fija><button appBoton ancho="completo">Crear prenda</button></app-accion-fija>
 */
@Component({
  selector: 'app-accion-fija',
  template: `
    <div
      class="fixed inset-x-0 bottom-0 z-20 border-t border-borde bg-fondo px-3 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]"
      [class]="soloEnCelular() ? 'lg:static lg:border-0 lg:p-0' : ''"
      [class.hidden]="teclado.abierto() && !soloEnCelular()"
    >
      <div class="mx-auto max-w-2xl"><ng-content /></div>
    </div>
  `,
  host: {
    class: 'block h-[calc(4rem+max(0.875rem,env(safe-area-inset-bottom)))] shrink-0',
    '[class]': "soloEnCelular() ? 'lg:h-auto' : ''",
  },
})
export class AccionFija {
  readonly soloEnCelular = input(false);
  protected readonly teclado = inject(Teclado);

  constructor() {
    inject(DestroyRef).onDestroy(inject(AccionesFijas).sumar());
  }
}

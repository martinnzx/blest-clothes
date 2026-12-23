import { Service, signal } from '@angular/core';

/** Lo que una pantalla pone en el encabezado del panel mientras muestra otra cosa. */
export interface EncabezadoDeAdentro {
  titulo: string;
  /** Lo que lee el lector de pantalla en la flecha: "Volver a la venta". */
  nombreVolver: string;
  volver: () => void;
}

/**
 * El encabezado del panel sale de los datos de la ruta (app.routes.ts). Una pantalla que se muestra de dos maneras en
 * la misma ruta, como "Nueva venta" con su buscador abierto, lo cambia por acá y lo saca al terminar.
 */
@Service()
export class EncabezadoPropio {
  private readonly _actual = signal<EncabezadoDeAdentro | null>(null);
  readonly actual = this._actual.asReadonly();

  poner(encabezado: EncabezadoDeAdentro | null): void {
    this._actual.set(encabezado);
  }
}

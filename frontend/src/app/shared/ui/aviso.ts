import { Component, Service, inject, signal } from '@angular/core';

import { Boton } from './boton';

/** Cuánto se ve un aviso, en milisegundos. */
const DURACION = 3000;

/**
 * Avisos cortos de "listo, se guardó" para toda la app (por ejemplo, "Stock guardado").
 * Cualquier pantalla llama a mostrar(); el componente <app-aviso> (en el Layout del panel) lo dibuja.
 *
 * Hace falta porque las variantes y las fotos se guardan al instante, sin un botón "Guardar":
 * sin un aviso, la dueña no sabe si el cambio quedó guardado.
 */
@Service()
export class Avisos {
  private readonly _mensaje = signal<string | null>(null);
  readonly mensaje = this._mensaje.asReadonly();
  private readonly _errores = signal<string[]>([]);
  readonly errores = this._errores.asReadonly();
  private temporizador?: ReturnType<typeof setTimeout>;

  mostrar(texto: string): void {
    clearTimeout(this.temporizador); // un aviso nuevo reemplaza al anterior y reinicia la cuenta
    this._mensaje.set(texto);
    this.temporizador = setTimeout(() => this._mensaje.set(null), DURACION);
  }

  /**
   * Un error que hay que ver sí o sí, de algo que terminó cuando la dueña ya estaba en otra pantalla.
   * No se va solo: queda hasta que lo cierra, y uno nuevo no tapa al anterior. Los errores de la pantalla actual se muestran en la pantalla.
   */
  mostrarError(texto: string): void {
    this._errores.update((errores) => [...errores, texto]);
  }

  cerrarError(indice: number): void {
    this._errores.update((errores) => errores.filter((_, i) => i !== indice));
  }
}

/**
 * El cartelito del aviso: abajo, justo arriba de la barra o de la acción fija, para que se vea aunque la
 * dueña haya bajado en la pantalla. role=status: los lectores de pantalla también lo anuncian.
 */
@Component({
  selector: 'app-aviso',
  imports: [Boton],
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-2 px-4"
    >
      @for (error of avisos.errores(); track $index) {
        <div
          role="alert"
          class="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg border border-error bg-error-suave py-2 pr-2 pl-4 text-sm text-error shadow-lg"
        >
          <p class="min-w-0 flex-1">{{ error }}</p>
          <button appBoton variante="texto" type="button" (click)="avisos.cerrarError($index)">
            Cerrar
          </button>
        </div>
      }
      <div role="status" aria-live="polite">
        @if (avisos.mensaje(); as mensaje) {
          <p class="rounded-full bg-tinta px-4 py-2 text-sm font-medium text-fondo shadow-lg">
            ✓ {{ mensaje }}
          </p>
        }
      </div>
    </div>
  `,
})
export class Aviso {
  protected readonly avisos = inject(Avisos);
}

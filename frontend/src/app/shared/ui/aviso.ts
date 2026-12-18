import { Component, Service, inject, signal } from '@angular/core';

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
  private temporizador?: ReturnType<typeof setTimeout>;

  mostrar(texto: string): void {
    clearTimeout(this.temporizador); // un aviso nuevo reemplaza al anterior y reinicia la cuenta
    this._mensaje.set(texto);
    this.temporizador = setTimeout(() => this._mensaje.set(null), DURACION);
  }
}

/**
 * El cartelito del aviso: abajo, justo arriba de la barra de navegación, para que se vea aunque la
 * dueña haya bajado en la pantalla. role=status: los lectores de pantalla también lo anuncian.
 */
@Component({
  selector: 'app-aviso',
  template: `
    <div
      role="status"
      aria-live="polite"
      class="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4"
    >
      @if (avisos.mensaje(); as mensaje) {
        <p class="rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          ✓ {{ mensaje }}
        </p>
      }
    </div>
  `,
})
export class Aviso {
  protected readonly avisos = inject(Avisos);
}

import { Component, input } from '@angular/core';

/**
 * Un campo de formulario completo: la etiqueta, el control (que se pone adentro) y el error.
 *
 * El error sale con id="{para}-error", que es el id al que apunta el aria-describedby del control:
 * así el lector de pantalla lee el error al llegar al campo. La pantalla sigue decidiendo cuándo hay error.
 *
 *   <app-campo etiqueta="Nombre" para="nombre" [error]="mostrarError('nombre') ? mensajeDeError('nombre') : null">
 *     <input appEntrada id="nombre" formControlName="nombre" ... />
 *   </app-campo>
 */
@Component({
  selector: 'app-campo',
  template: `
    <label [for]="para()" class="block text-sm font-medium text-tinta">
      {{ etiqueta() }}
      @if (opcional()) {
        <span class="font-normal text-tinta-tenue">(opcional)</span>
      }
    </label>
    <div class="mt-1"><ng-content /></div>
    @if (ayuda(); as ayuda) {
      <p [id]="para() + '-ayuda'" class="mt-1 text-sm text-tinta-suave">{{ ayuda }}</p>
    }
    @if (error(); as error) {
      <p [id]="para() + '-error'" class="mt-1 text-sm text-error">{{ error }}</p>
    }
  `,
  host: { class: 'block min-w-0' },
})
export class Campo {
  readonly etiqueta = input.required<string>();
  /** El id del control de adentro. */
  readonly para = input.required<string>();
  /** El mensaje de error, o null si no hay que mostrar ninguno. */
  readonly error = input<string | null>(null);
  readonly ayuda = input<string | null>(null);
  readonly opcional = input(false);
}

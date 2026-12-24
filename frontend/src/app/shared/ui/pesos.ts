import { Component, input } from '@angular/core';

/**
 * La caja de un importe, con el "$" adentro. Hace de campo: el <input> va adentro y no lleva clases, porque el borde,
 * el foco y el error (aria-invalid) se dibujan en la caja.
 *
 *   <app-pesos [grande]="true"><input id="total" type="text" inputmode="numeric" /></app-pesos>
 */
@Component({
  selector: 'app-pesos',
  template: `<span aria-hidden="true">$</span><ng-content />`,
  host: {
    class:
      'flex items-center gap-2 rounded-[0.625rem] border border-borde-fuerte bg-superficie px-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca has-disabled:opacity-50 has-aria-invalid:border-error has-aria-invalid:ring-1 has-aria-invalid:ring-error [&>input]:h-full [&>input]:min-w-0 [&>input]:flex-1 [&>input]:bg-transparent [&>input]:text-[length:inherit] [&>input]:outline-none',
    '[class]': "grande() ? 'h-15 text-[1.625rem] font-semibold' : 'h-12.5 text-[1.0625rem]'",
  },
})
export class Pesos {
  /** Para el importe que más importa de la pantalla. */
  readonly grande = input(false);
}

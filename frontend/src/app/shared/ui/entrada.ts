import { Directive } from '@angular/core';

/**
 * El estilo de los campos de formulario de Blest (input, select y textarea). Como Boton, va como atributo
 * sobre el elemento nativo, así siguen funcionando formControlName, inputmode y autocomplete.
 *
 * Con aria-invalid="true" (que las pantallas ya ponen cuando hay un error) el borde se pone rojo solo:
 * no hace falta repetir [class.border-...] en cada campo. 50 px de alto y 17 px de texto, más que el mínimo de la constitution §7.
 *
 *   <input appEntrada id="nombre" formControlName="nombre" [attr.aria-invalid]="mostrarError('nombre')" />
 */
@Directive({
  selector: 'input[appEntrada], select[appEntrada], textarea[appEntrada]',
  host: {
    class:
      'block min-h-12.5 w-full min-w-0 max-w-full rounded-[0.625rem] border border-borde-fuerte bg-superficie px-3.5 py-2.5 text-[1.0625rem] text-tinta placeholder:text-tinta-tenue focus:border-marca disabled:opacity-60 aria-invalid:border-error aria-invalid:ring-1 aria-invalid:ring-error',
  },
})
export class Entrada {}

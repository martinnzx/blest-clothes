import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Campo } from './campo';
import { Entrada } from './entrada';

@Component({
  imports: [Campo, Entrada],
  template: `
    <app-campo etiqueta="Nombre" para="nombre" [error]="error()" [opcional]="opcional()">
      <input
        appEntrada
        id="nombre"
        [attr.aria-invalid]="error() !== null"
        [attr.aria-describedby]="error() ? 'nombre-error' : null"
      />
    </app-campo>
  `,
})
class ConCampo {
  readonly error = signal<string | null>(null);
  readonly opcional = signal(false);
}

function montar() {
  const fixture = TestBed.createComponent(ConCampo);
  fixture.detectChanges();
  const pantalla = fixture.nativeElement as HTMLElement;
  return { fixture, pantalla, host: fixture.componentInstance };
}

describe('Campo y Entrada', () => {
  it('la etiqueta queda asociada al control', () => {
    const { pantalla } = montar();

    const etiqueta = pantalla.querySelector('label')!;
    expect(etiqueta.htmlFor).toBe('nombre');
    expect(etiqueta.textContent?.trim()).toBe('Nombre');
  });

  it('sin error no muestra ningún mensaje', () => {
    const { pantalla } = montar();

    expect(pantalla.querySelector('#nombre-error')).toBeNull();
  });

  it('el error aparece con el id al que apunta el aria-describedby del control', () => {
    const { fixture, pantalla, host } = montar();

    host.error.set('Poné un nombre');
    fixture.detectChanges();

    const input = pantalla.querySelector('input')!;
    const error = pantalla.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(error?.textContent).toBe('Poné un nombre');
    expect(error?.classList).toContain('text-error');
  });

  it('marca los campos opcionales', () => {
    const { fixture, pantalla, host } = montar();

    host.opcional.set(true);
    fixture.detectChanges();

    expect(pantalla.querySelector('label')?.textContent).toContain('(opcional)');
  });

  it('el control tiene el estilo de Blest, 50 px de alto y el borde de error con aria-invalid', () => {
    const { pantalla } = montar();

    const input = pantalla.querySelector('input')!;
    expect(input.classList).toContain('min-h-12.5');
    expect(input.classList).toContain('border-borde-fuerte');
    expect(input.classList).toContain('aria-invalid:border-error');
  });
});

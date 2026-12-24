import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AnchoBoton, Boton, VarianteBoton } from './boton';

@Component({
  imports: [Boton],
  template: `<button
    appBoton
    class="mt-4"
    [variante]="variante()"
    [ancho]="ancho()"
    [disabled]="deshabilitado()"
    (click)="clics = clics + 1"
  >
    Guardar
  </button>`,
})
class ConBoton {
  readonly variante = signal<VarianteBoton>('principal');
  readonly ancho = signal<AnchoBoton>('normal');
  readonly deshabilitado = signal(false);
  clics = 0;
}

function montar() {
  const fixture = TestBed.createComponent(ConBoton);
  fixture.detectChanges();
  const boton = (fixture.nativeElement as HTMLElement).querySelector('button')!;
  return { fixture, boton, host: fixture.componentInstance };
}

describe('Boton', () => {
  it('por defecto es el principal: bordó con texto blanco y 44 px de alto como mínimo', () => {
    const { boton } = montar();

    expect(boton.classList).toContain('bg-marca');
    expect(boton.classList).toContain('text-blanco');
    expect(boton.classList).toContain('min-h-11');
  });

  it('conserva las clases que le pone la pantalla', () => {
    const { boton } = montar();

    expect(boton.classList).toContain('mt-4');
  });

  it('cada variante cambia su estilo', () => {
    const { fixture, boton, host } = montar();

    host.variante.set('peligro');
    fixture.detectChanges();
    expect(boton.classList).toContain('text-error');
    expect(boton.classList).not.toContain('bg-marca');

    host.variante.set('texto');
    fixture.detectChanges();
    expect(boton.classList).toContain('text-marca');

    host.variante.set('secundario');
    fixture.detectChanges();
    expect(boton.classList).toContain('border-marca');

    host.variante.set('icono');
    fixture.detectChanges();
    expect(boton.classList).toContain('min-w-11');
    expect(boton.classList).not.toContain('px-4');
  });

  it('el ancho completo ocupa toda la fila y es más alto', () => {
    const { fixture, boton, host } = montar();
    expect(boton.classList).not.toContain('w-full');

    host.ancho.set('completo');
    fixture.detectChanges();
    expect(boton.classList).toContain('w-full');
    expect(boton.classList).toContain('min-h-13');
    expect(boton.classList).not.toContain('min-h-11');
  });

  it('deshabilitado no responde al toque', () => {
    const { fixture, boton, host } = montar();
    host.deshabilitado.set(true);
    fixture.detectChanges();

    boton.click();

    expect(host.clics).toBe(0);
    expect(boton.classList).toContain('disabled:opacity-50');
  });
});

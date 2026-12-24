import { TestBed } from '@angular/core/testing';

import { Buscador } from './buscador';

describe('Buscador', () => {
  const deVerdad = document.createElement('input');
  const enfocar = () => deVerdad.focus();
  const provisorio = () => document.querySelector('body > input[aria-label="Buscar prendas"]');

  beforeEach(() => document.body.append(deVerdad));
  afterEach(() => deVerdad.remove());

  it('desde otra pantalla enfoca algo en el mismo toque, y después le pasa el foco al campo (CA-15)', () => {
    const buscador = TestBed.inject(Buscador);

    buscador.pedir(); // sin esperar: iOS solo abre el teclado en el mismo toque
    expect(document.activeElement).toBe(provisorio());
    expect(provisorio()).not.toBeNull();

    buscador.atender(enfocar);
    expect(document.activeElement).toBe(deVerdad);
    expect(provisorio()).toBeNull();
  });

  it('en el catálogo va directo al campo', () => {
    const buscador = TestBed.inject(Buscador);
    buscador.atender(enfocar);

    buscador.pedir();

    expect(document.activeElement).toBe(deVerdad);
    expect(provisorio()).toBeNull();
  });

  it('si se cierra el teclado antes de que abra el catálogo, no queda nada en la página', () => {
    TestBed.inject(Buscador).pedir();

    (document.activeElement as HTMLElement).blur();

    expect(provisorio()).toBeNull();
  });
});

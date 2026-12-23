import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { apretarEscape, simularDialogo } from '../../../testing/dialogo-de-prueba';
import { Hoja } from './hoja';

@Component({
  imports: [Hoja],
  template: `
    <app-hoja titulo="titulo" (cerrada)="cierres = cierres + 1">
      <h2 id="titulo">Filtros</h2>
      <button type="button">Talle S</button>
    </app-hoja>
  `,
})
class ConHoja {
  readonly hoja = viewChild.required(Hoja);
  cierres = 0;
}

function montar() {
  const fixture = TestBed.createComponent(ConHoja);
  fixture.detectChanges();
  const dialogo = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  return { dialogo, host: fixture.componentInstance, hoja: fixture.componentInstance.hoja() };
}

const unInstante = () => new Promise((r) => setTimeout(r));

describe('Hoja', () => {
  beforeAll(simularDialogo);

  it('arranca cerrada, y al abrirla su nombre es el del título', () => {
    const { dialogo, hoja } = montar();
    expect(dialogo.open).toBe(false);

    hoja.abrir();

    expect(dialogo.open).toBe(true);
    expect(dialogo.getAttribute('aria-labelledby')).toBe('titulo');
  });

  it('se cierra tocando afuera, y avisa una vez', async () => {
    const { dialogo, hoja, host } = montar();
    hoja.abrir();

    dialogo.click(); // el fondo oscuro es parte del <dialog>
    await unInstante();

    expect(dialogo.open).toBe(false);
    expect(host.cierres).toBe(1);
  });

  it('tocar adentro no la cierra', () => {
    const { dialogo, hoja } = montar();
    hoja.abrir();

    dialogo.querySelector('button')!.click();
    dialogo.querySelector('h2')!.click();

    expect(dialogo.open).toBe(true);
  });

  it('con Escape también avisa', async () => {
    const { dialogo, hoja, host } = montar();
    hoja.abrir();

    apretarEscape(dialogo);
    await unInstante();

    expect(host.cierres).toBe(1);
  });

  it('si se vuelve a abrir enseguida, el aviso del cierre anterior no cuenta', async () => {
    const { dialogo, hoja, host } = montar();
    hoja.abrir();
    hoja.cerrar();
    hoja.abrir();
    await unInstante();

    expect(dialogo.open).toBe(true);
    expect(host.cierres).toBe(0);
  });
});

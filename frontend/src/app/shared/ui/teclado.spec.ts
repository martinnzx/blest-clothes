import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AccionFija } from './accion-fija';
import { Barra } from './barra';

@Component({
  imports: [AccionFija, Barra],
  template: `
    <app-barra
      etiqueta="Principal"
      [destinos]="[{ texto: 'Inicio', icono: 'inicio', ruta: '/' }]"
    />
    <app-accion-fija><button>Crear prenda</button></app-accion-fija>
  `,
})
class PantallaFalsa {}

/** El visualViewport del navegador, que jsdom no tiene. */
class Visible extends EventTarget {
  height = 800;
  scale = 1;
  cambiar(height: number, scale = 1) {
    Object.assign(this, { height, scale });
    this.dispatchEvent(new Event('resize'));
  }
}

describe('Teclado', () => {
  let visible: Visible;

  beforeEach(() => {
    visible = new Visible();
    vi.stubGlobal('visualViewport', visible);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function escondidos(alto: number, escala?: number) {
    const fixture = TestBed.createComponent(PantallaFalsa);
    await fixture.whenStable();
    const mirar = async () => {
      await fixture.whenStable();
      return ['nav', 'app-accion-fija > div'].map((s) =>
        fixture.nativeElement.querySelector(s).classList.contains('hidden'),
      );
    };
    visible.cambiar(alto, escala);
    const abierto = await mirar();
    visible.cambiar(800);
    return { abierto, cerrado: await mirar() };
  }

  it('con el teclado abierto esconde la barra y el botón fijo, y al cerrarlo vuelven', async () => {
    expect(await escondidos(480)).toEqual({ abierto: [true, true], cerrado: [false, false] });
  });

  it('la barra de direcciones del navegador no cuenta como teclado', async () => {
    expect((await escondidos(744)).abierto).toEqual([false, false]);
  });

  it('agrandar la página con dos dedos tampoco', async () => {
    expect((await escondidos(400, 2)).abierto).toEqual([false, false]);
  });
});

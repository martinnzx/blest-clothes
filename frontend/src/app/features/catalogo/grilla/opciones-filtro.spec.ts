import { TestBed } from '@angular/core/testing';

import { OpcionesFiltro, Toque, alternar } from './opciones-filtro';

describe('OpcionesFiltro', () => {
  function crear(enColumna: boolean) {
    const fixture = TestBed.createComponent(OpcionesFiltro);
    const toques: Toque[] = [];
    fixture.componentRef.setInput('talles', [
      { id: 10, nombre: 'S' },
      { id: 11, nombre: 'M' },
    ]);
    fixture.componentRef.setInput('colores', [
      { id: 20, nombre: 'Negro', muestra: '#000000' },
      { id: 21, nombre: 'Blanco', muestra: '#ffffff' },
    ]);
    fixture.componentRef.setInput('talleIds', [10]);
    fixture.componentRef.setInput('colorIds', [20]);
    fixture.componentRef.setInput('enColumna', enColumna);
    fixture.componentInstance.tocado.subscribe((t) => toques.push(t));
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    const boton = (nombre: string) =>
      [...pantalla.querySelectorAll('button')].find(
        (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === nombre,
      )!;
    return { fixture, pantalla, boton, toques };
  }

  it.each([
    ['la hoja', false],
    ['la columna', true],
  ])('en %s están las mismas opciones, con lo elegido marcado', (_, enColumna) => {
    const { boton, toques } = crear(enColumna);

    expect(['S', 'M', 'Negro', 'Blanco'].map((n) => boton(n).getAttribute('aria-pressed'))).toEqual(
      ['true', 'false', 'true', 'false'],
    );

    boton('M').click();
    boton('Negro').click();

    expect(toques).toEqual([
      { lista: 'talleIds', id: 11 },
      { lista: 'colorIds', id: 20 },
    ]);
  });

  it('alternar agrega lo que no estaba y saca lo que estaba, sin tocar la otra lista', () => {
    const eleccion = { talleIds: [10], colorIds: [20] };

    expect(alternar(eleccion, { lista: 'talleIds', id: 11 })).toEqual({
      talleIds: [10, 11],
      colorIds: [20],
    });
    expect(alternar(eleccion, { lista: 'colorIds', id: 20 })).toEqual({
      talleIds: [10],
      colorIds: [],
    });
  });

  it('sin talles ni colores no muestra títulos vacíos', () => {
    const { fixture, pantalla } = crear(true);
    fixture.componentRef.setInput('talles', []);
    fixture.componentRef.setInput('colores', []);
    fixture.detectChanges();

    expect(pantalla.textContent?.trim()).toBe('');
  });
});

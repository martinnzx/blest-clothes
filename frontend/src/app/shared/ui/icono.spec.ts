import { TestBed } from '@angular/core/testing';

import { Icono, NombreIcono } from './icono';

function montar(nombre: NombreIcono) {
  const fixture = TestBed.createComponent(Icono);
  fixture.componentRef.setInput('nombre', nombre);
  fixture.detectChanges();
  const icono = fixture.nativeElement as HTMLElement;
  return { fixture, icono, svg: icono.querySelector('svg')! };
}

describe('Icono', () => {
  it('dibuja el ícono pedido, con su trazo y su círculo', () => {
    const { icono } = montar('buscar');

    expect(icono.querySelector('path')?.getAttribute('d')).toBe('M16.5 16.5L21 21');
    expect(icono.querySelector('circle')?.getAttribute('r')).toBe('7');
  });

  it('cambia el dibujo si cambia el nombre', () => {
    const { fixture, icono } = montar('mas');

    fixture.componentRef.setInput('nombre', 'menos');
    fixture.detectChanges();

    expect(icono.querySelectorAll('path')).toHaveLength(1);
    expect(icono.querySelector('path')?.getAttribute('d')).toBe('M5 12h14');
  });

  it('es decorativo: el lector de pantalla no lo anuncia', () => {
    const { icono } = montar('salir');

    expect(icono.getAttribute('aria-hidden')).toBe('true');
  });

  it('mide 24 px, y se le puede cambiar el tamaño y el grosor', () => {
    const { fixture, svg } = montar('inicio');
    expect(svg.getAttribute('width')).toBe('24');
    expect(svg.getAttribute('stroke-width')).toBe('1.5');

    fixture.componentRef.setInput('tamanio', 18);
    fixture.componentRef.setInput('grueso', true);
    fixture.detectChanges();

    expect(svg.getAttribute('width')).toBe('18');
    expect(svg.getAttribute('height')).toBe('18');
    expect(svg.getAttribute('stroke-width')).toBe('2');
  });
});

import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Pestana } from './pestana';

@Component({
  imports: [Pestana],
  template: `
    <button appPestana type="button" class="ml-2" [seleccionada]="elegida()">Vestidos</button>
    <a appPestana href="/admin/listas/talles" [seleccionada]="elegida()">Talles</a>
  `,
})
class ConPestanas {
  readonly elegida = signal(false);
}

function montar() {
  const fixture = TestBed.createComponent(ConPestanas);
  fixture.detectChanges();
  const pantalla = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    boton: pantalla.querySelector('button')!,
    link: pantalla.querySelector('a')!,
    host: fixture.componentInstance,
  };
}

describe('Pestana', () => {
  it('en un botón avisa con aria-pressed si está elegida', () => {
    const { fixture, boton, host } = montar();
    expect(boton.getAttribute('aria-pressed')).toBe('false');

    host.elegida.set(true);
    fixture.detectChanges();

    expect(boton.getAttribute('aria-pressed')).toBe('true');
    expect(boton.hasAttribute('aria-current')).toBe(false);
  });

  it('en un link avisa con aria-current, solo si está elegida', () => {
    const { fixture, link, host } = montar();
    expect(link.hasAttribute('aria-current')).toBe(false);

    host.elegida.set(true);
    fixture.detectChanges();

    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.hasAttribute('aria-pressed')).toBe(false);
  });

  it('la elegida se ve subrayada en bordó', () => {
    const { fixture, boton, host } = montar();
    expect(boton.classList).toContain('border-transparent');

    host.elegida.set(true);
    fixture.detectChanges();

    expect(boton.classList).toContain('border-marca');
    expect(boton.classList).toContain('text-marca');
    expect(boton.classList).not.toContain('border-transparent');
  });

  it('conserva las clases de la pantalla y mide 44 px como mínimo para tocar', () => {
    const { boton } = montar();

    expect(boton.classList).toContain('ml-2');
    expect(boton.classList).toContain('min-h-11.5');
    expect(boton.classList).toContain('min-w-11');
  });
});

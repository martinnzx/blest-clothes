import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Chip } from './chip';

@Component({
  imports: [Chip],
  template: `<button appChip type="button" [seleccionado]="elegido()" [tachado]="sinStock()">
    Activas
  </button>`,
})
class ConChip {
  readonly elegido = signal(false);
  readonly sinStock = signal(false);
}

describe('Chip', () => {
  it('avisa con aria-pressed si está elegido y cambia de estilo', () => {
    const fixture = TestBed.createComponent(ConChip);
    fixture.detectChanges();
    const chip = (fixture.nativeElement as HTMLElement).querySelector('button')!;

    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(chip.classList).toContain('border-borde-fuerte');
    expect(chip.classList).not.toContain('bg-marca');
    expect(chip.classList).toContain('min-h-11');

    fixture.componentInstance.elegido.set(true);
    fixture.detectChanges();

    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(chip.classList).toContain('bg-marca');
    expect(chip.classList).toContain('text-blanco');
  });

  it('en una fila que se desliza no se achica por debajo de su texto', () => {
    const fixture = TestBed.createComponent(ConChip);
    fixture.detectChanges();
    const chip = (fixture.nativeElement as HTMLElement).querySelector('button')!;

    expect(chip.classList).toContain('shrink-0');
  });

  it('tachado: se ve tachado y no se puede tocar', () => {
    const fixture = TestBed.createComponent(ConChip);
    fixture.componentInstance.sinStock.set(true);
    fixture.detectChanges();
    const chip = (fixture.nativeElement as HTMLElement).querySelector('button')!;

    expect(chip.disabled).toBe(true);
    expect(chip.classList).toContain('tachado');
    expect(chip.classList).not.toContain('border-borde-fuerte');
  });
});

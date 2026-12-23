import { TestBed } from '@angular/core/testing';

import { Logo } from './logo';

describe('Logo', () => {
  it('muestra "BLEST" y el lector de pantalla lee "Blest Clothes"', () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();
    const logo = fixture.nativeElement as HTMLElement;

    expect(logo.querySelector('[aria-hidden="true"]')?.textContent).toBe('BLEST');
    expect(logo.querySelector('.sr-only')?.textContent).toBe('Blest Clothes');
  });

  it('usa la letra del logo y cambia de tamaño', () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();
    const logo = fixture.nativeElement as HTMLElement;
    expect(logo.classList).toContain('font-logo');
    expect(logo.classList).toContain('text-[2rem]');

    fixture.componentRef.setInput('tamanio', 'mediano');
    fixture.detectChanges();
    expect(logo.classList).toContain('text-[2.375rem]');

    fixture.componentRef.setInput('tamanio', 'grande');
    fixture.detectChanges();
    expect(logo.classList).toContain('text-[2.875rem]');
    expect(logo.classList).not.toContain('text-[2rem]');
  });
});

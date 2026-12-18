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

  it('usa la fuente de la marca y crece en el tamaño grande', () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();
    const logo = fixture.nativeElement as HTMLElement;
    expect(logo.classList).toContain('font-serif');
    expect(logo.classList).toContain('text-[1.75rem]');

    fixture.componentRef.setInput('tamanio', 'grande');
    fixture.detectChanges();
    expect(logo.classList).toContain('text-5xl');
  });
});

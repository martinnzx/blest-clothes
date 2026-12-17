import { TestBed } from '@angular/core/testing';

import { Aviso, Avisos } from './aviso';

describe('Aviso', () => {
  afterEach(() => vi.useRealTimers());

  it('muestra el mensaje y lo saca solo después de unos segundos', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(Aviso);
    const avisos = TestBed.inject(Avisos);

    avisos.mostrar('Stock guardado');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('✓ Stock guardado');

    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });

  it('un aviso nuevo reemplaza al anterior', () => {
    const avisos = TestBed.inject(Avisos);

    avisos.mostrar('Foto subida');
    avisos.mostrar('Orden guardado');

    expect(avisos.mensaje()).toBe('Orden guardado');
  });
});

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

  it('un error queda hasta que se cierra, aunque aparezca otro aviso', async () => {
    const fixture = TestBed.createComponent(Aviso);
    const avisos = TestBed.inject(Avisos);

    avisos.mostrarError('La venta no se registró.');
    avisos.mostrarError('Otro error.');
    avisos.mostrar('Stock guardado');
    await fixture.whenStable();
    expect(avisos.errores()).toEqual(['La venta no se registró.', 'Otro error.']); // no se pisan
    const alerta = () => fixture.nativeElement.querySelector('[role=alert]') as HTMLElement | null;
    expect(alerta()?.textContent).toContain('La venta no se registró.');

    alerta()!.querySelector('button')!.click();
    await fixture.whenStable();
    expect(alerta()?.textContent).toContain('Otro error.');
    alerta()!.querySelector('button')!.click();
    await fixture.whenStable();
    expect(alerta()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('✓ Stock guardado');
  });
});

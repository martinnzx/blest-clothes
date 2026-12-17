import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Panel } from './panel';

describe('Panel', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function crear() {
    const fixture = TestBed.createComponent(Panel);
    await fixture.whenStable();
    return fixture;
  }

  it('saluda con el email que devuelve /api/admin/me', async () => {
    const fixture = await crear();

    backend.expectOne('/api/admin/me').flush({ email: 'admin@blest.local' });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h2')?.textContent).toContain(
      'Hola, admin@blest.local',
    );
    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  it('si el backend falla muestra un error, y "Reintentar" vuelve a pedir (CA-32)', async () => {
    const fixture = await crear();
    backend.expectOne('/api/admin/me').flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    const alerta = fixture.nativeElement.querySelector('[role=alert]') as HTMLElement;
    expect(alerta.textContent).toContain('No pudimos cargar el panel');

    alerta.querySelector('button')!.click();
    backend.expectOne('/api/admin/me').flush({ email: 'admin@blest.local' });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
    expect(fixture.nativeElement.querySelector('h2')?.textContent).toContain('admin@blest.local');
  });
});

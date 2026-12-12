import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { jwtDePrueba } from '../../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from '../../../core/auth/auth';
import { Panel } from './panel';

describe('Panel', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => backend.verify());

  async function crear() {
    const fixture = TestBed.createComponent(Panel);
    backend.expectOne('/api/admin/me').flush({ email: 'admin@blest.local' });
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('saluda con el email que devuelve /api/admin/me', async () => {
    const pantalla = await crear();

    expect(pantalla.querySelector('h2')?.textContent).toContain('Hola, admin@blest.local');
  });

  it('"Cerrar sesión" borra la pulsera y vuelve al login (CA-6)', async () => {
    const pantalla = await crear();

    pantalla.querySelector('button')!.click();

    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/admin/login'], {});
  });
});

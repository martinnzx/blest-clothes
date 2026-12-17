import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { jwtDePrueba } from '../testing/jwt-de-prueba';
import { routes } from './app.routes';
import { CLAVE_TOKEN } from './core/auth/auth';

/** Las rutas reales, navegando como lo haría la dueña. */
describe('rutas del panel', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('sin sesión, entrar a /admin termina en el login (CA-7)', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin');

    expect(TestBed.inject(Router).url).toBe('/admin/login');
  });

  it('con sesión, /admin muestra el panel', async () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin');

    expect(TestBed.inject(Router).url).toBe('/admin');
  });
});

describe('rutas del panel: cualquier /admin/**', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('sin sesión, una ruta inventada del panel también termina en el login (CA-7)', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin/no-existe');

    expect(TestBed.inject(Router).url).toBe('/admin/login');
  });

  it('con sesión, una ruta del panel que no existe vuelve al inicio del panel', async () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin/no-existe');

    expect(TestBed.inject(Router).url).toBe('/admin');
  });
});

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

  it('/admin/listas abre en Categorías, y en las tres "Listas" queda marcada en la barra (CA-53 del rediseño)', async () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin/listas');
    expect(TestBed.inject(Router).url).toBe('/admin/listas/categorias');

    for (const lista of ['categorias', 'talles', 'colores']) {
      await harness.navigateByUrl(`/admin/listas/${lista}`);
      const actuales = [
        ...harness.fixture.nativeElement.querySelectorAll('nav [aria-current=page]'),
      ].map((a: HTMLAnchorElement) => a.getAttribute('href'));
      expect(actuales).toEqual([`/admin/listas/${lista}`, '/admin/listas']); // la pestaña y la barra
    }
  });
});

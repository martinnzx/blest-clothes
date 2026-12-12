import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { jwtDePrueba } from '../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from './auth';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  /** Ejecuta el guard como lo haría el router (dentro del sistema de inyección de Angular). */
  function ejecutarGuard() {
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  function comoTexto(resultado: unknown): string {
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  it('con sesión vigente deja pasar', () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));

    expect(ejecutarGuard()).toBe(true);
  });

  it('sin sesión manda al login (CA-7)', () => {
    expect(comoTexto(ejecutarGuard())).toBe('/admin/login');
  });

  it('con la sesión vencida manda al login avisando que expiró (CA-5)', () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(-60));

    expect(comoTexto(ejecutarGuard())).toBe('/admin/login?expirada=1');
  });
});

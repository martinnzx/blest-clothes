import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { jwtDePrueba } from '../../../testing/jwt-de-prueba';
import { Auth, CLAVE_TOKEN, vencimientoDe } from './auth';

describe('Auth', () => {
  let http: HttpTestingController;
  let router: Router;

  /** Crea el servicio DESPUÉS de preparar localStorage, igual que al abrir la app. */
  function crearServicio(): Auth {
    return TestBed.inject(Auth);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      // HttpClient "de mentira": los pedidos no salen a la red, los contestamos desde el test
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => http.verify()); // ningún pedido quedó sin contestar

  it('sin token guardado, no está logueada', () => {
    expect(crearServicio().estaLogueada()).toBe(false);
  });

  it('login exitoso guarda el token en el signal y en localStorage', () => {
    const auth = crearServicio();
    const token = jwtDePrueba(3600);

    auth.login('admin@blest.local', 'admin-dev-123').subscribe();

    const pedido = http.expectOne('/api/auth/login');
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({ email: 'admin@blest.local', password: 'admin-dev-123' });
    pedido.flush({ token, expiraEn: '2026-12-12T08:00:00Z' });

    expect(auth.token()).toBe(token);
    expect(localStorage.getItem(CLAVE_TOKEN)).toBe(token);
    expect(auth.estaLogueada()).toBe(true);
  });

  it('login fallido no guarda nada y el error llega a quien llamó', () => {
    const auth = crearServicio();
    let status = 0;

    auth.login('admin@blest.local', 'mal').subscribe({ error: (e) => (status = e.status) });
    http.expectOne('/api/auth/login').flush(
      { detail: 'Email o contraseña incorrectos' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(status).toBe(401);
    expect(auth.token()).toBeNull();
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
  });

  it('al recargar la página sigue logueada: lee el token de localStorage (CA-4)', () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));

    expect(crearServicio().estaLogueada()).toBe(true);
  });

  it('con un token vencido no está logueada (CA-5)', () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(-60));

    expect(crearServicio().estaLogueada()).toBe(false);
  });

  it('con un token roto no está logueada', () => {
    localStorage.setItem(CLAVE_TOKEN, 'esto-no-es-un-jwt');

    expect(crearServicio().estaLogueada()).toBe(false);
  });

  it('logout borra el token y vuelve al login (CA-6)', () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    const auth = crearServicio();

    auth.logout();

    expect(auth.token()).toBeNull();
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/admin/login'], {});
  });

  it('logout por sesión vencida avisa al login con ?expirada=1', () => {
    crearServicio().logout(true);

    expect(router.navigate).toHaveBeenCalledWith(['/admin/login'], { queryParams: { expirada: 1 } });
  });
});

describe('vencimientoDe', () => {
  it('lee el exp del token y lo pasa a milisegundos', () => {
    const token = jwtDePrueba(100);
    const esperado = (Math.floor(Date.now() / 1000) + 100) * 1000;

    expect(vencimientoDe(token)).toBe(esperado);
  });

  it('devuelve null si no hay token', () => {
    expect(vencimientoDe(null)).toBeNull();
  });
});

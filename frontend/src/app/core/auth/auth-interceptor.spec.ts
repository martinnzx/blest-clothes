import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { jwtDePrueba } from '../../../testing/jwt-de-prueba';
import { Auth, CLAVE_TOKEN } from './auth';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: Auth;
  const token = jwtDePrueba(3600);

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(CLAVE_TOKEN, token); // hay sesión
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])), // el interceptor real
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    vi.spyOn(auth, 'logout').mockImplementation(() => {});
  });

  afterEach(() => backend.verify());

  it('agrega la pulsera a los pedidos del panel', () => {
    http.get('/api/admin/me').subscribe();

    const pedido = backend.expectOne('/api/admin/me');
    expect(pedido.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    pedido.flush({ email: 'admin@blest.local' });
  });

  it('NO agrega la pulsera a otros pedidos (ej. el catálogo público)', () => {
    http.get('/api/public/prendas').subscribe();

    const pedido = backend.expectOne('/api/public/prendas');
    expect(pedido.request.headers.has('Authorization')).toBe(false);
    pedido.flush([]);
  });

  it('si el panel responde 401, cierra la sesión avisando que expiró (CA-5)', () => {
    let recibioElError = false;
    http.get('/api/admin/me').subscribe({ error: () => (recibioElError = true) });

    backend.expectOne('/api/admin/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logout).toHaveBeenCalledWith(true);
    expect(recibioElError).toBe(true); // quien hizo el pedido también se entera
  });

  it('un 401 del login NO cierra la sesión: significa contraseña incorrecta (CA-2)', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => {} });

    backend.expectOne('/api/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('otros errores del panel (ej. 500) no cierran la sesión', () => {
    http.get('/api/admin/me').subscribe({ error: () => {} });

    backend.expectOne('/api/admin/me').flush(null, { status: 500, statusText: 'Server Error' });

    expect(auth.logout).not.toHaveBeenCalled();
  });
});

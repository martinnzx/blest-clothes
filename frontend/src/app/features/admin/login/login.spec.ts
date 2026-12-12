import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { jwtDePrueba } from '../../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from '../../../core/auth/auth';
import { Login } from './login';

@Component({ template: 'panel' })
class PanelFalso {}

describe('Login', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  async function abrir(url = '/admin/login') {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';

  function escribir(id: string, valor: string) {
    const input = pantalla().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input')); // así se entera el formulario reactivo
  }

  async function enviar() {
    pantalla().querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/login', component: Login },
          { path: 'admin', component: PanelFalso },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('con los campos vacíos no envía nada y marca cada campo (CA-3)', async () => {
    await abrir();

    await enviar();

    backend.expectNone('/api/auth/login');
    expect(texto()).toContain('Ingresá tu email.');
    expect(texto()).toContain('Ingresá tu contraseña.');
  });

  it('con un email mal escrito no envía nada (CA-3)', async () => {
    await abrir();
    escribir('email', 'esto-no-es-un-email');
    escribir('password', 'algo');

    await enviar();

    backend.expectNone('/api/auth/login');
    expect(texto()).toContain('El email no tiene un formato válido.');
  });

  it('con credenciales correctas entra al panel (CA-1)', async () => {
    await abrir();
    escribir('email', 'admin@blest.local');
    escribir('password', 'admin-dev-123');

    await enviar();
    backend.expectOne('/api/auth/login').flush({ token: jwtDePrueba(3600), expiraEn: '' });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/admin');
  });

  it('con credenciales incorrectas muestra el mensaje genérico (CA-2)', async () => {
    await abrir();
    escribir('email', 'admin@blest.local');
    escribir('password', 'mal');

    await enviar();
    backend.expectOne('/api/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    await harness.fixture.whenStable();

    expect(texto()).toContain('Email o contraseña incorrectos');
    expect(TestBed.inject(Router).url).toBe('/admin/login');
  });

  it('si llega con ?expirada=1 avisa que la sesión expiró (CA-5)', async () => {
    await abrir('/admin/login?expirada=1');

    expect(texto()).toContain('Tu sesión expiró');
  });

  it('pide a los buscadores que no la indexen', async () => {
    await abrir();

    expect(TestBed.inject(Meta).getTag("name='robots'")?.content).toBe('noindex');
  });

  it('si el panel rebota la navegación después del login, no queda trabado y avisa (code review)', async () => {
    // Simula el caso del reloj adelantado: el backend da un token válido, pero el guard del panel lo rechaza.
    TestBed.inject(Router).resetConfig([
      { path: 'admin/login', component: Login },
      {
        path: 'admin',
        component: PanelFalso,
        canActivate: [() => TestBed.inject(Router).parseUrl('/admin/login?expirada=1')],
      },
    ]);
    await abrir();
    escribir('email', 'admin@blest.local');
    escribir('password', 'admin-dev-123');

    await enviar();
    backend.expectOne('/api/auth/login').flush({ token: jwtDePrueba(3600), expiraEn: '' });
    await harness.fixture.whenStable();

    const boton = pantalla().querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect(boton.disabled).toBe(false);
    expect(boton.textContent).toContain('Ingresar');
    expect(texto()).toContain('Tu sesión expiró');
  });

  it('si ya tiene sesión, va directo al panel', async () => {
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));

    await abrir();

    expect(TestBed.inject(Router).url).toBe('/admin');
  });
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { simularDialogo } from '../../../../testing/dialogo-de-prueba';
import { jwtDePrueba } from '../../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from '../../../core/auth/auth';
import { Layout } from './layout';

@Component({ selector: 'test-inicio', template: '<p>pantalla de inicio</p>' })
class InicioFalso {}

@Component({ selector: 'test-prendas', template: '<p>pantalla de prendas</p>' })
class PrendasFalsa {}

@Component({ selector: 'test-ventas', template: '<p>pantalla de ventas</p>' })
class VentasFalsa {}

describe('Layout del panel', () => {
  let harness: RouterTestingHarness;

  beforeAll(simularDialogo);

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'admin',
            component: Layout,
            children: [
              { path: '', component: InicioFalso },
              { path: 'prendas', component: PrendasFalsa },
              { path: 'ventas', component: VentasFalsa },
            ],
          },
          { path: 'admin/login', children: [] },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas');
  });

  const pantalla = () => harness.fixture.nativeElement as HTMLElement;
  const enlace = (href: string) => pantalla().querySelector(`nav a[href="${href}"]`)!;

  it('muestra la pantalla hija adentro y la barra con Inicio · Prendas · Ventas · Listas · Salir', () => {
    expect(pantalla().textContent).toContain('pantalla de prendas');
    const opciones = [...pantalla().querySelectorAll('nav li')].map((li) => li.textContent?.trim());
    expect(opciones).toEqual(['Inicio', 'Prendas', 'Ventas', 'Listas', 'Salir']);
  });

  it('en /admin marca solo "Inicio"', async () => {
    await harness.navigateByUrl('/admin');

    expect(enlace('/admin').getAttribute('aria-current')).toBe('page');
    expect(enlace('/admin/prendas').getAttribute('aria-current')).toBeNull();
    expect(enlace('/admin/ventas').getAttribute('aria-current')).toBeNull();
    expect(enlace('/admin/listas').getAttribute('aria-current')).toBeNull();
  });

  it('en /admin/prendas marca solo "Prendas" y no "Inicio"', () => {
    expect(enlace('/admin/prendas').getAttribute('aria-current')).toBe('page');
    expect(enlace('/admin').getAttribute('aria-current')).toBeNull();
    expect(enlace('/admin/listas').getAttribute('aria-current')).toBeNull();
  });

  it('en /admin/ventas?periodo=mes mantiene marcada "Ventas"', async () => {
    await harness.navigateByUrl('/admin/ventas?periodo=mes');

    expect(enlace('/admin/ventas').getAttribute('aria-current')).toBe('page');
    expect(enlace('/admin').getAttribute('aria-current')).toBeNull();
    expect(enlace('/admin/prendas').getAttribute('aria-current')).toBeNull();
  });

  it('"Salir" cierra la sesión y vuelve al login', async () => {
    pantalla().querySelector<HTMLButtonElement>('nav button')!.click();
    await harness.fixture.whenStable();

    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/admin/login');
  });

  it('no muestra ningún link de WhatsApp (CA-11)', () => {
    expect(pantalla().querySelector('a[href*="wa.me"]')).toBeNull();
  });
});

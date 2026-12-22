import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { jwtDePrueba } from '../../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from '../../../core/auth/auth';
import { Layout } from './layout';

@Component({ template: '<p>pantalla de prendas</p>' })
class PrendasFalsa {}

describe('Layout del panel', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(CLAVE_TOKEN, jwtDePrueba(3600));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'admin',
            component: Layout,
            children: [{ path: 'prendas', component: PrendasFalsa }],
          },
          { path: 'admin/login', children: [] },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas');
  });

  const pantalla = () => harness.fixture.nativeElement as HTMLElement;

  it('muestra la pantalla hija adentro y la barra con Prendas · Ventas · Listas · Salir', () => {
    expect(pantalla().textContent).toContain('pantalla de prendas');
    const opciones = [...pantalla().querySelectorAll('nav li')].map((li) => li.textContent?.trim());
    expect(opciones).toEqual(['Prendas', 'Ventas', 'Listas', 'Salir']);
  });

  it('marca la sección en la que está', () => {
    const prendas = pantalla().querySelector('nav a[href="/admin/prendas"]')!;
    expect(prendas.getAttribute('aria-current')).toBe('page');
    expect(
      pantalla().querySelector('nav a[href="/admin/listas"]')!.getAttribute('aria-current'),
    ).toBeNull();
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

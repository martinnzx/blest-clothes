import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { simularDialogo } from '../../../../testing/dialogo-de-prueba';
import { jwtDePrueba } from '../../../../testing/jwt-de-prueba';
import { CLAVE_TOKEN } from '../../../core/auth/auth';
import { AccionFija } from '../../../shared/ui/accion-fija';
import { EncabezadoPropio } from './encabezado-propio';
import { EncabezadoPanel, Layout } from './layout';

@Component({ selector: 'test-inicio', template: '<p>pantalla de inicio</p>' })
class InicioFalso {}

@Component({ selector: 'test-prendas', template: '<p>pantalla de prendas</p>' })
class PrendasFalsa {}

@Component({ selector: 'test-ventas', template: '<p>pantalla de ventas</p>' })
class VentasFalsa {}

@Component({
  selector: 'test-nueva-venta',
  imports: [AccionFija],
  template: '<app-accion-fija><button>Confirmar venta</button></app-accion-fija>',
})
class NuevaVentaFalsa {}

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
              {
                path: 'ventas/nueva',
                component: NuevaVentaFalsa,
                data: {
                  volver: { ruta: '/admin/ventas', nombre: 'Volver a Ventas' },
                  titulo: 'Nueva venta',
                } satisfies EncabezadoPanel,
              },
              {
                path: 'prendas/:id',
                component: PrendasFalsa,
                data: {
                  volver: { ruta: '/admin/prendas', nombre: 'Volver a Prendas' },
                } satisfies EncabezadoPanel,
              },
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
  const encabezado = () => pantalla().querySelector('header')!;
  const salir = () => encabezado().querySelector<HTMLButtonElement>('button[aria-label="Salir"]');
  const hoja = () => pantalla().querySelector('dialog')!;
  const botonDeLaHoja = (nombre: string) =>
    [...hoja().querySelectorAll('button')].find((b) => b.textContent?.trim() === nombre)!;
  const enlace = (href: string) => pantalla().querySelector(`nav a[href="${href}"]`)!;

  it('muestra la pantalla hija adentro y la barra con Inicio · Prendas · Ventas · Listas (CA-33)', () => {
    expect(pantalla().textContent).toContain('pantalla de prendas');
    const opciones = [...pantalla().querySelectorAll('nav li')].map((li) => li.textContent?.trim());
    expect(opciones).toEqual(['Inicio', 'Prendas', 'Ventas', 'Listas']);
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

  it('"Salir" pregunta antes, y con "Volver" no pasa nada (CA-34)', async () => {
    salir()!.click();
    await harness.fixture.whenStable();
    expect(hoja().open).toBe(true);
    expect(hoja().textContent).toContain('¿Salir del panel?');

    botonDeLaHoja('Volver').click();
    await harness.fixture.whenStable();

    expect(hoja().open).toBe(false);
    expect(localStorage.getItem(CLAVE_TOKEN)).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/admin/prendas');
  });

  it('en una pantalla principal, el encabezado tiene el logo y "Salir", sin flecha', () => {
    expect(encabezado().querySelector('app-logo')).toBeTruthy();
    expect(encabezado().querySelector('a[aria-label^="Volver"]')).toBeNull();
    expect(salir()).toBeTruthy();
  });

  it('en una pantalla de adentro, la flecha reemplaza a "Salir"', async () => {
    await harness.navigateByUrl('/admin/prendas/4');

    const flecha = encabezado().querySelector('a[aria-label="Volver a Prendas"]');
    expect(flecha?.getAttribute('href')).toBe('/admin/prendas');
    expect(encabezado().querySelector('app-logo')).toBeTruthy();
    expect(salir()).toBeNull();
  });

  it('con título, va la flecha y el título en lugar del logo', async () => {
    await harness.navigateByUrl('/admin/ventas/nueva');

    expect(encabezado().querySelector('h1')?.textContent?.trim()).toBe('Nueva venta');
    expect(encabezado().querySelector('a[aria-label="Volver a Ventas"]')).toBeTruthy();
    expect(encabezado().querySelector('app-logo')).toBeNull();
  });

  it('una acción fija saca la barra, que vuelve al salir de esa pantalla', async () => {
    await harness.navigateByUrl('/admin/ventas/nueva');
    await harness.fixture.whenStable();
    expect(pantalla().querySelector('nav')).toBeNull();
    expect(pantalla().textContent).toContain('Confirmar venta');

    await harness.navigateByUrl('/admin/ventas');
    await harness.fixture.whenStable();
    expect(pantalla().querySelector('nav')).toBeTruthy();
  });

  it('confirmar "Salir" cierra la sesión y vuelve al login', async () => {
    salir()!.click();
    await harness.fixture.whenStable();
    botonDeLaHoja('Salir').click();
    await harness.fixture.whenStable();

    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/admin/login');
  });

  it('no muestra ningún link de WhatsApp (CA-11)', () => {
    expect(pantalla().querySelector('a[href*="wa.me"]')).toBeNull();
  });

  it('una pantalla puede poner su propio encabezado, y al sacarlo vuelve el de la ruta (CA-51)', async () => {
    await harness.navigateByUrl('/admin/ventas/nueva');
    const volver = vi.fn();
    const encabezado = TestBed.inject(EncabezadoPropio);
    encabezado.poner({ titulo: 'Agregar prenda', nombreVolver: 'Volver a la venta', volver });
    await harness.fixture.whenStable();

    const pantalla = harness.fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelector('h1')!.textContent).toContain('Agregar prenda');
    expect(pantalla.querySelectorAll('header a, header button')).toHaveLength(1);
    pantalla.querySelector<HTMLButtonElement>('header [aria-label="Volver a la venta"]')!.click();
    expect(volver).toHaveBeenCalled();

    encabezado.poner(null);
    await harness.fixture.whenStable();
    expect(pantalla.querySelector('h1')!.textContent).toContain('Nueva venta');
  });
});

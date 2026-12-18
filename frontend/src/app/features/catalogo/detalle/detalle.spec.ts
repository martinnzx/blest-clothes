import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PrendaCatalogo } from '../catalogo-api';
import { prendaCatalogo } from '../../../../testing/prenda-catalogo-de-prueba';
import { Detalle } from './detalle';

describe('Detalle de una prenda', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => harness.fixture.whenStable();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'prendas/:id', component: Detalle },
          { path: '', children: [] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function abrir(respuesta: PrendaCatalogo) {
    harness = await RouterTestingHarness.create('/prendas/7');
    await estable();
    backend.expectOne('/api/public/prendas/7').flush(respuesta);
    await estable();
  }

  it('muestra las fotos, los datos y pone el título de la pestaña', async () => {
    await abrir(prendaCatalogo());

    expect(texto()).toContain('Top morley');
    expect(texto()).toContain('$ 18.000');
    expect(texto()).toContain('Tops');
    expect(texto()).toContain('De algodón con lycra.');
    const fotos = pantalla().querySelectorAll('ul[aria-label="Fotos de la prenda"] img');
    expect(fotos.length).toBe(2);
    expect(fotos[0].getAttribute('src')).toBe('/api/public/fotos/a.jpg');
    expect(fotos[0].getAttribute('loading')).toBe('eager');
    expect(fotos[1].getAttribute('loading')).toBe('lazy');
    expect(texto()).toContain('Foto 1 de 2');
    expect(TestBed.inject(Title).getTitle()).toBe('Top morley · Blest Clothes');
    // El lugar del botón de WhatsApp (004) ya está reservado
    expect(pantalla().querySelector('[data-lugar="whatsapp"]')).toBeTruthy();
  });

  it('una prenda sin stock se ve igual, marcada', async () => {
    await abrir(prendaCatalogo({ sinStock: true }));

    expect(texto()).toContain('Top morley');
    expect(texto()).toContain('Sin stock');
  });

  it('un 404 dice que ya no está disponible y ofrece volver al catálogo', async () => {
    harness = await RouterTestingHarness.create('/prendas/7');
    await estable();
    backend
      .expectOne('/api/public/prendas/7')
      .flush(
        { detail: 'Esta prenda ya no está disponible' },
        { status: 404, statusText: 'Not Found' },
      );
    await estable();

    expect(texto()).toContain('Esta prenda ya no está disponible');
    const volver = [...pantalla().querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Ver el catálogo'),
    );
    expect(volver?.getAttribute('href')).toBe('/');
  });

  it('otro error muestra "Reintentar", que vuelve a pedir', async () => {
    harness = await RouterTestingHarness.create('/prendas/7');
    await estable();
    backend.expectOne('/api/public/prendas/7').flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(pantalla().querySelector('[role="alert"]')?.textContent).toContain('No pudimos cargar');
    [...pantalla().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Reintentar'))!
      .click();
    await estable();
    backend.expectOne('/api/public/prendas/7').flush(prendaCatalogo());
    await estable();

    expect(texto()).toContain('Top morley');
  });
});

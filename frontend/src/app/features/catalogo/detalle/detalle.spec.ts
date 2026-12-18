import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PrendaCatalogo } from '../catalogo-api';
import { prendaCatalogo, variante } from '../../../../testing/prenda-catalogo-de-prueba';
import { CatalogoEstado } from '../catalogo-estado';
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

  it('un link mal copiado dice que no está disponible, sin preguntarle al backend', async () => {
    harness = await RouterTestingHarness.create();
    for (const direccion of ['/prendas/12abc', '/prendas/99999999999999999999']) {
      await harness.navigateByUrl(direccion);
      await estable();

      backend.expectNone(() => true); // ningún pedido: el backend contestaría 400, no 404
      expect(texto()).toContain('Esta prenda ya no está disponible');
      expect(texto()).not.toContain('Reintentar');
    }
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

  it('si entró directo por un link, ofrece ir al catálogo', async () => {
    await abrir(prendaCatalogo());

    expect(pantalla().querySelector('a[href="/"]')?.textContent).toContain('Ver el catálogo');
  });

  it('si vino de la grilla, "Volver al catálogo" es el Atrás del navegador', async () => {
    TestBed.inject(CatalogoEstado).guardarGrilla({
      clave: '',
      tarjetas: [],
      pagina: 0,
      ultima: true,
    });
    await abrir(prendaCatalogo());

    const volver = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Volver al catálogo'),
    );
    expect(volver).toBeTruthy();
  });

  describe('talle y color', () => {
    const conVariantes = () =>
      prendaCatalogo({
        variantes: [
          variante('L', 'Negro', true, 'ULTIMAS_UNIDADES'),
          variante('M', 'Negro', false),
          variante('M', 'Blanco', true, 'ULTIMA_UNIDAD'),
          variante('S', 'Blanco', false),
        ],
      });
    const chipTalle = (nombre: string) =>
      [...pantalla().querySelectorAll<HTMLButtonElement>('button[aria-pressed]')].find(
        (b) => b.textContent?.trim() === nombre,
      )!;
    const circulo = (nombre: string) =>
      pantalla().querySelector<HTMLButtonElement>(`button[title="${nombre}"]`)!;

    it('los talles van en su orden y el que no tiene stock está tachado', async () => {
      await abrir(conVariantes());

      const talles = [...pantalla().querySelectorAll('fieldset')]
        .find((f) => f.textContent?.includes('Talle'))!
        .querySelectorAll('button');
      expect([...talles].map((b) => b.textContent?.trim())).toEqual(['S', 'M', 'L']);
      expect(chipTalle('S').disabled).toBe(true);
      expect(chipTalle('S').getAttribute('aria-label')).toBe('S (sin stock)');
      expect(chipTalle('M').disabled).toBe(false);
    });

    it('elegir un color tacha los talles que no tienen stock en ese color', async () => {
      await abrir(conVariantes());

      circulo('Negro').click();
      await estable();

      expect(circulo('Negro').getAttribute('aria-pressed')).toBe('true');
      expect(texto()).toContain('Color: Negro');
      expect(chipTalle('M').disabled).toBe(true); // M negro agotado
      expect(chipTalle('L').disabled).toBe(false);

      // Tocarlo de nuevo lo suelta
      circulo('Negro').click();
      await estable();
      expect(chipTalle('M').disabled).toBe(false);
    });

    it('con talle y color elegidos avisa "¡Última unidad!" o "¡Últimas unidades!"', async () => {
      await abrir(conVariantes());

      chipTalle('M').click();
      await estable();
      expect(circulo('Negro').disabled).toBe(true); // M negro agotado
      expect(texto()).not.toContain('¡Últim');

      circulo('Blanco').click();
      await estable();
      expect(texto()).toContain('¡Última unidad!'); // M blanco: queda 1

      circulo('Blanco').click(); // se suelta el color, para poder elegir L
      await estable();
      chipTalle('L').click();
      await estable();
      circulo('Negro').click();
      await estable();
      expect(texto()).toContain('¡Últimas unidades!'); // L negro: quedan 2
    });

    it('una prenda sin stock tiene todos los talles y colores tachados', async () => {
      await abrir(
        prendaCatalogo({
          sinStock: true,
          variantes: [variante('M', 'Negro', false), variante('L', 'Blanco', false)],
        }),
      );

      expect(chipTalle('M').disabled).toBe(true);
      expect(chipTalle('L').disabled).toBe(true);
      expect(circulo('Negro').disabled).toBe(true);
      expect(circulo('Blanco').disabled).toBe(true);
    });
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PrendaCatalogo } from '../catalogo-api';
import { prendaCatalogo, variante } from '../../../../testing/prenda-catalogo-de-prueba';
import { AccionesFijas } from '../../../shared/ui/accion-fija';
import { DESDE_UNA_TARJETA } from '../catalogo-estado';
import { NUMERO_WHATSAPP } from '../whatsapp';
import { Detalle } from './detalle';

describe('Detalle de una prenda', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const puntitos = () => pantalla().querySelectorAll('[aria-hidden="true"] > span.size-2');
  const estable = () => harness.fixture.whenStable();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'prendas/:id', component: Detalle },
          { path: '', pathMatch: 'full', children: [] },
          { path: 'prendas', children: [] },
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
    expect(texto()).toContain('Hacemos envíos a todo el país');
    expect(texto()).toContain('De algodón con lycra.');
    const fotos = pantalla().querySelectorAll('ul[aria-label="Fotos de la prenda"] img');
    expect(fotos.length).toBe(2);
    expect(puntitos().length).toBe(2);
    expect(fotos[0].getAttribute('src')).toBe('/api/public/fotos/a.jpg');
    expect(fotos[0].getAttribute('loading')).toBe('eager');
    expect(fotos[1].getAttribute('loading')).toBe('lazy');
    expect(texto()).toContain('Foto 1 de 2');
    expect(TestBed.inject(Title).getTitle()).toBe('Top morley · Blest Clothes');
    expect(pantalla().querySelector('[data-lugar="whatsapp"]')).toBeTruthy();
  });

  it('con una sola foto ocupa todo el ancho, sin puntitos (CA-23)', async () => {
    await abrir(prendaCatalogo({ fotos: prendaCatalogo().fotos.slice(0, 1) }));

    const foto = pantalla().querySelector('ul[aria-label="Fotos de la prenda"] li')!;
    expect(foto.classList).toContain('w-full');
    expect(puntitos().length).toBe(0);
    expect(texto()).not.toContain('Foto 1 de 1');
  });

  it('los botones pasan de a una foto y se apagan en las puntas (CA-30)', async () => {
    await abrir(
      prendaCatalogo({
        fotos: [1, 2, 3].map((id) => ({ id, orden: id, url: `/${id}.jpg`, urlMiniatura: '' })),
      }),
    );
    // jsdom no calcula medidas: 3 fotos de 510 px, cada 516, en una fila de 900
    const fila = pantalla().querySelector<HTMLElement>('ul[aria-label="Fotos de la prenda"]')!;
    Object.defineProperties(fila, {
      clientWidth: { value: 900 },
      scrollWidth: { value: 1542 },
      scrollLeft: { value: 0, writable: true },
    });
    [...fila.children].forEach((li, i) =>
      Object.defineProperty(li, 'offsetLeft', { value: i * 516 }),
    );
    const boton = (nombre: string) =>
      pantalla().querySelector<HTMLButtonElement>(`button[aria-label="${nombre}"]`)!;
    const deslizar = async (a = fila.scrollLeft) => {
      fila.scrollLeft = Math.min(a, 1542 - 900); // el navegador no pasa del final
      fila.dispatchEvent(new Event('scroll'));
      await estable();
    };
    await deslizar(0);
    expect([boton('Fotos anteriores').disabled, boton('Más fotos').disabled]).toEqual([
      true,
      false,
    ]);

    boton('Más fotos').click();
    await deslizar();
    expect(fila.scrollLeft).toBe(516);
    expect(texto()).toContain('Foto 2 de 3');
    expect([boton('Fotos anteriores').disabled, boton('Más fotos').disabled]).toEqual([
      false,
      false,
    ]);

    boton('Más fotos').click();
    await deslizar();
    expect(texto()).toContain('Foto 3 de 3');
    expect(boton('Más fotos').disabled).toBe(true);

    boton('Fotos anteriores').click();
    expect(fila.scrollLeft).toBe(642 - 516);
  });

  it('"Ver más" lleva al catálogo filtrado por su categoría (CA-28)', async () => {
    await abrir(prendaCatalogo());

    const verMas = [...pantalla().querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Ver más tops'),
    );
    expect(verMas?.getAttribute('href')).toBe('/prendas?categoriaId=3');
  });

  it('la barra se saca solo con la prenda cargada (CA-25, CA-26)', async () => {
    const barraAfuera = TestBed.inject(AccionesFijas).hay;
    harness = await RouterTestingHarness.create('/prendas/7');
    await estable();
    expect(barraAfuera()).toBe(false); // cargando

    backend.expectOne('/api/public/prendas/7').flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(barraAfuera()).toBe(false); // falló

    [...pantalla().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Reintentar'))!
      .click();
    await estable();
    backend.expectOne('/api/public/prendas/7').flush(prendaCatalogo());
    await estable();
    expect(barraAfuera()).toBe(true);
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
    expect(volver?.getAttribute('href')).toBe('/prendas');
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

    expect(pantalla().querySelector('a[href="/prendas"]')?.getAttribute('aria-label')).toBe(
      'Ver el catálogo',
    );
    expect(pantalla().querySelector('button[aria-label="Volver"]')).toBeNull();
  });

  it.each(['/', '/prendas?categoriaId=3'])(
    'si tocó la prenda en "%s", "Volver" regresa ahí (CA-27)',
    async (origen) => {
      harness = await RouterTestingHarness.create(origen);
      const router = TestBed.inject(Router);
      router.setUpLocationChangeListener(); // en la app lo hace el arranque: sin esto no se entera del Atrás
      await router.navigateByUrl('/prendas/7', { state: DESDE_UNA_TARJETA });
      await estable();
      backend.expectOne('/api/public/prendas/7').flush(prendaCatalogo());
      await estable();

      pantalla().querySelector<HTMLButtonElement>('button[aria-label="Volver"]')!.click();
      await vi.waitFor(() => expect(router.url).toBe(origen));
    },
  );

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

    it('con talle y color elegidos avisa "Última unidad" o "Últimas unidades"', async () => {
      await abrir(conVariantes());

      chipTalle('M').click();
      await estable();
      expect(circulo('Negro').disabled).toBe(true); // M negro agotado
      expect(texto()).not.toContain('Última unidad');

      circulo('Blanco').click();
      await estable();
      expect(texto()).toContain('Última unidad en este talle y color'); // M blanco: queda 1

      circulo('Blanco').click(); // se suelta el color, para poder elegir L
      await estable();
      chipTalle('L').click();
      await estable();
      circulo('Negro').click();
      await estable();
      expect(texto()).toContain('Últimas unidades en este talle y color'); // L negro: quedan 2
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

  describe('botón de WhatsApp', () => {
    const botonWhatsApp = () =>
      pantalla().querySelector<HTMLAnchorElement>('[data-lugar="whatsapp"] a')!;
    const mensajeDelHref = () => {
      const href = botonWhatsApp().getAttribute('href') ?? '';
      const prefijo = `https://wa.me/${NUMERO_WHATSAPP}?text=`;
      expect(href.startsWith(prefijo)).toBe(true);
      return decodeURIComponent(href.slice(prefijo.length));
    };

    it('con stock muestra "Consultar por WhatsApp" con el link y los datos de la prenda', async () => {
      await abrir(prendaCatalogo());

      const link = botonWhatsApp();
      expect(link.textContent).toContain('Consultar por WhatsApp');
      expect(link.textContent).toContain('(se abre WhatsApp)');
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');

      const origen = TestBed.inject(DOCUMENT).location.origin;
      expect(origen).toMatch(/^https?:\/\//);
      const mensaje = mensajeDelHref();
      expect(mensaje).toContain('*Top morley* - $ 18.000');
      expect(mensaje).toContain('¿Qué talles y colores tienen?');
      expect(mensaje).toContain(`${origen}/prendas/7`);
    });

    it('al elegir talle y color actualiza el mensaje del link (CA-5)', async () => {
      await abrir(
        prendaCatalogo({
          variantes: [variante('M', 'Negro', true), variante('L', 'Blanco', true)],
        }),
      );

      [...pantalla().querySelectorAll<HTMLButtonElement>('button[aria-pressed]')]
        .find((b) => b.textContent?.trim() === 'M')!
        .click();
      await estable();
      expect(mensajeDelHref()).toContain('Talle: M\n¿En qué colores la tienen?');

      pantalla().querySelector<HTMLButtonElement>('button[title="Negro"]')!.click();
      await estable();
      expect(mensajeDelHref()).toContain('Talle: M · Color: Negro');
    });

    it('sin stock dice "Consultar si vuelve a entrar" y pregunta si vuelve (CA-7, CA-8)', async () => {
      await abrir(prendaCatalogo({ sinStock: true }));

      const link = botonWhatsApp();
      expect(link.textContent).toContain('Consultar si vuelve a entrar');
      expect(link.textContent).toContain('(se abre WhatsApp)');
      const mensaje = mensajeDelHref();
      expect(mensaje).toContain('*Top morley*');
      expect(mensaje).toContain('¿Va a volver a entrar?');
      expect(mensaje).not.toContain('$ 18.000');
    });
  });
});

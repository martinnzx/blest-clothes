import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { Pagina } from '../../../../core/api/pagina';
import { PrendaTarjeta, PrendasApi } from '../prendas-api';
import { Lista } from './lista';

@Component({ template: '' })
class OtraPantalla {}

describe('Lista de prendas', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const tarjeta = (id: number, cambios: Partial<PrendaTarjeta> = {}): PrendaTarjeta => ({
    id,
    nombre: `Prenda ${id}`,
    categoria: 'Tops',
    precio: 18000,
    activa: true,
    stockTotal: 5,
    portadaUrl: `/api/public/fotos/p${id}-min.jpg`,
    ...cambios,
  });

  const pagina = (
    contenido: PrendaTarjeta[],
    numero = 0,
    ultima = true,
    total = contenido.length,
  ): Pagina<PrendaTarjeta> => ({
    contenido,
    pagina: numero,
    tamanio: 20,
    totalElementos: total,
    ultima,
  });

  /** El próximo pedido al listado (sin importar los parámetros). */
  const pedidoListado = (): TestRequest => backend.expectOne((r) => r.url === '/api/admin/prendas');
  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const nombres = () =>
    [...pantalla().querySelectorAll('li a > span > span:first-child')].map((p) =>
      p.textContent?.trim(),
    );
  const estable = () => harness.fixture.whenStable();
  const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function abrir(primera: Pagina<PrendaTarjeta>, url = '/admin/prendas') {
    harness = await RouterTestingHarness.create(url);
    await estable();
    backend.expectOne('/api/admin/categorias').flush([
      { id: 1, nombre: 'Tops', cantidadPrendas: 2 },
      { id: 2, nombre: 'Jeans', cantidadPrendas: 1 },
    ]);
    pedidoListado().flush(primera);
    await estable();
  }

  function tocarEstado(chip: 'Todas' | 'Activas' | 'Inactivas') {
    const grupo = pantalla().querySelector('[role="group"][aria-label="Estado"]')!;
    [...grupo.querySelectorAll('button')].find((b) => b.textContent?.trim() === chip)!.click();
  }

  const pestana = (nombre: string) =>
    [...pantalla().querySelectorAll<HTMLButtonElement>('[aria-label="Categoría"] button')].find(
      (b) => b.textContent?.trim() === nombre,
    )!;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/prendas', component: Lista }]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('muestra las prendas con portada, nombre, precio y stock, y marca solo las inactivas (CA-28, CA-43 del rediseño)', async () => {
    await abrir(
      pagina([tarjeta(1), tarjeta(2, { activa: false, stockTotal: 0, portadaUrl: null })]),
    );

    const [primera, segunda] = [...pantalla().querySelectorAll('li')];
    expect(primera.querySelector('img')!.getAttribute('src')).toBe('/api/public/fotos/p1-min.jpg');
    expect(primera.textContent).toContain('Prenda 1');
    expect(primera.textContent).toContain('$ 18.000');
    expect(primera.textContent).not.toMatch(/activa/i);
    expect(primera.textContent).toContain('5 en stock');
    expect(primera.querySelector('a')!.getAttribute('href')).toBe('/admin/prendas/1');
    expect(segunda.textContent).toContain('Sin foto');
    expect(segunda.textContent).toContain('Inactiva, no se ve en el catálogo');
    expect(segunda.textContent).toContain('Sin stock');
    expect(texto()).toContain('2 prendas');
  });

  it('busca recién cuando la dueña deja de escribir (CA-29)', async () => {
    await abrir(pagina([tarjeta(1)]));
    const buscador = pantalla().querySelector<HTMLInputElement>('input[type=search]')!;

    for (const parcial of ['c', 'ca', 'camperon']) {
      buscador.value = parcial;
      buscador.dispatchEvent(new Event('input'));
      await estable();
    }
    backend.expectNone((r) => r.url === '/api/admin/prendas'); // todavía no: está escribiendo

    await esperar(350);
    await estable();
    const pedido = pedidoListado(); // un solo pedido, con el texto completo
    expect(pedido.request.params.get('q')).toBe('camperon');
    pedido.flush(pagina([tarjeta(9, { nombre: 'Camperón de cuero' })]));
    await estable();

    expect(nombres()).toEqual(['Camperón de cuero']);
  });

  it('si se tocó otra pantalla justo después de escribir, la búsqueda no cancela el cambio de pantalla', async () => {
    await abrir(pagina([tarjeta(1)]));
    const router = TestBed.inject(Router);
    let descargada!: () => void;
    const descarga = new Promise<void>((r) => (descargada = r));
    router.resetConfig([
      ...router.config,
      { path: 'lenta', loadComponent: () => descarga.then(() => OtraPantalla) },
    ]);

    const buscador = pantalla().querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'top';
    buscador.dispatchEvent(new Event('input'));
    const llego = router.navigateByUrl('/lenta');
    await esperar(350); // la búsqueda iría a la URL acá, con la otra pantalla todavía descargándose
    descargada();

    expect(await llego).toBe(true);
    await estable();
    expect(router.url).toBe('/lenta');
  });

  it('si termina de guardarse un stock con la lista ya abierta, se actualiza', async () => {
    await abrir(pagina([tarjeta(1, { stockTotal: 1 })]));

    TestBed.inject(PrendasApi).cambiarStock(1, 10, 0, 1).subscribe();
    backend.expectOne('/api/admin/prendas/1/variantes/10').flush({ id: 10, stock: 0 });
    await estable();
    pedidoListado().flush(pagina([tarjeta(1, { stockTotal: 0 })]));
    await estable();

    expect(texto()).not.toContain('1 en stock');
  });

  it('los filtros se combinan entre sí (CA-30)', async () => {
    await abrir(pagina([tarjeta(1)]));

    pestana('Jeans').click();
    await estable();
    pedidoListado().flush(pagina([]));
    await estable();

    tocarEstado('Inactivas');
    await estable();
    const params = pedidoListado().request.params;
    expect(params.get('categoriaId')).toBe('2');
    expect(params.get('activa')).toBe('false');
    expect(pestana('Jeans').getAttribute('aria-pressed')).toBe('true');
    expect(pestana('Todo').getAttribute('aria-pressed')).toBe('false');
  });

  it('los filtros quedan en la URL: recargar los conserva (CA-57 del rediseño)', async () => {
    await abrir(pagina([tarjeta(1)]));
    pestana('Jeans').click();
    await estable();
    pedidoListado();
    tocarEstado('Inactivas');
    await estable();
    pedidoListado();
    expect(TestBed.inject(Router).url).toBe('/admin/prendas?categoriaId=2&estado=inactivas');
  });

  it('abre con los filtros de la URL, y tocar "Prendas" en la barra los limpia', async () => {
    harness = await RouterTestingHarness.create(
      '/admin/prendas?q=camperon&categoriaId=2&estado=inactivas',
    );
    await estable();
    backend
      .expectOne('/api/admin/categorias')
      .flush([{ id: 2, nombre: 'Jeans', cantidadPrendas: 1 }]);
    const { params } = pedidoListado().request;
    expect([params.get('q'), params.get('categoriaId'), params.get('activa')]).toEqual([
      'camperon',
      '2',
      'false',
    ]);
    const buscador = pantalla().querySelector<HTMLInputElement>('input[type=search]')!;
    expect(buscador.value).toBe('camperon');

    await harness.navigateByUrl('/admin/prendas');
    await estable();
    expect(pedidoListado().request.params.keys()).toEqual(['page']);
    expect(buscador.value).toBe('');
  });

  it('sin resultados con filtros, lo dice', async () => {
    await abrir(pagina([tarjeta(1)]));

    tocarEstado('Activas');
    await estable();
    pedidoListado().flush(pagina([]));
    await estable();

    expect(texto()).toContain('No encontramos prendas con esos filtros.');
  });

  it('sin ninguna prenda cargada, invita a cargar la primera', async () => {
    await abrir(pagina([]));

    expect(texto()).toContain('Todavía no cargaste prendas.');
  });

  it('"Ver más" trae la página siguiente y la suma abajo (CA-31)', async () => {
    await abrir(pagina([tarjeta(1), tarjeta(2)], 0, false, 3));
    const verMas = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ver más'),
    )!;

    verMas.click();
    const pedido = pedidoListado();
    expect(pedido.request.params.get('page')).toBe('1');
    pedido.flush(pagina([tarjeta(3)], 1, true, 3));
    await estable();

    expect(nombres()).toEqual(['Prenda 1', 'Prenda 2', 'Prenda 3']);
    expect(texto()).not.toContain('Ver más'); // era la última
  });

  it('si el listado falla muestra el error, y "Reintentar" vuelve a pedir', async () => {
    harness = await RouterTestingHarness.create('/admin/prendas');
    await estable();
    backend.expectOne('/api/admin/categorias').flush([]);
    pedidoListado().flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(texto()).toContain('No pudimos cargar las prendas');

    [...pantalla().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Reintentar'))!
      .click();
    await estable();
    pedidoListado().flush(pagina([tarjeta(1)]));
    await estable();

    expect(nombres()).toEqual(['Prenda 1']);
  });

  it('el chip de estado elegido queda marcado y "Todas" saca el filtro', async () => {
    await abrir(pagina([tarjeta(1)]));
    const chip = (texto: string) =>
      [...pantalla().querySelectorAll('[aria-label="Estado"] button')].find(
        (b) => b.textContent?.trim() === texto,
      )!;
    expect(chip('Todas').getAttribute('aria-pressed')).toBe('true');

    tocarEstado('Activas');
    await estable();
    pedidoListado().flush(pagina([tarjeta(1)]));
    await estable();
    expect(chip('Activas').getAttribute('aria-pressed')).toBe('true');
    expect(chip('Todas').getAttribute('aria-pressed')).toBe('false');

    tocarEstado('Todas');
    await estable();
    expect(pedidoListado().request.params.has('activa')).toBe(false);
  });
});

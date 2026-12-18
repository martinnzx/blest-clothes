import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Pagina } from '../../../../core/api/pagina';
import { PrendaTarjeta } from '../prendas-api';
import { Lista } from './lista';

describe('Lista de prendas', () => {
  let fixture: ComponentFixture<Lista>;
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
  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const nombres = () =>
    [...pantalla().querySelectorAll('li p:first-child')].map((p) => p.textContent?.trim());
  const estable = () => fixture.whenStable();
  const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function abrir(primera: Pagina<PrendaTarjeta>) {
    fixture = TestBed.createComponent(Lista);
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

  function elegir(etiqueta: string, valor: string) {
    const select = pantalla().querySelector<HTMLSelectElement>(`select[aria-label="${etiqueta}"]`)!;
    select.value = valor;
    select.dispatchEvent(new Event('change'));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('muestra las tarjetas con portada, nombre, categoría, precio, estado y stock (CA-28)', async () => {
    await abrir(
      pagina([tarjeta(1), tarjeta(2, { activa: false, stockTotal: 0, portadaUrl: null })]),
    );

    const [primera, segunda] = [...pantalla().querySelectorAll('li')];
    expect(primera.querySelector('img')!.getAttribute('src')).toBe('/api/public/fotos/p1-min.jpg');
    expect(primera.textContent).toContain('Prenda 1');
    expect(primera.textContent).toContain('Tops · $ 18.000');
    expect(primera.textContent).toContain('Activa');
    expect(primera.textContent).toContain('Stock: 5');
    expect(primera.querySelector('a')!.getAttribute('href')).toBe('/admin/prendas/1');
    expect(segunda.textContent).toContain('Sin foto');
    expect(segunda.textContent).toContain('Inactiva');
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

  it('los filtros se combinan entre sí (CA-30)', async () => {
    await abrir(pagina([tarjeta(1)]));

    elegir('Categoría', '2');
    await estable();
    pedidoListado().flush(pagina([]));
    await estable();

    tocarEstado('Inactivas');
    await estable();
    const params = pedidoListado().request.params;
    expect(params.get('categoriaId')).toBe('2');
    expect(params.get('activa')).toBe('false');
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
    fixture = TestBed.createComponent(Lista);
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

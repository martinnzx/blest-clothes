import { ViewportScroller } from '@angular/common';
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

import { simularDialogo } from '../../../../testing/dialogo-de-prueba';
import { Pagina } from '../../../core/api/pagina';
import { FiltrosDisponibles, TarjetaCatalogo } from '../catalogo-api';
import { Buscador } from '../buscador';
import { Grilla } from './grilla';

@Component({ template: '' })
class OtraPantalla {}

describe('Grilla del catálogo', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const tarjeta = (id: number, cambios: Partial<TarjetaCatalogo> = {}): TarjetaCatalogo => ({
    id,
    nombre: `Prenda ${id}`,
    precio: 18000,
    portadaUrl: `/api/public/fotos/p${id}-min.jpg`,
    sinStock: false,
    ...cambios,
  });

  const pagina = (
    contenido: TarjetaCatalogo[],
    numero = 0,
    ultima = true,
  ): Pagina<TarjetaCatalogo> => ({
    contenido,
    pagina: numero,
    tamanio: 12,
    totalElementos: contenido.length,
    ultima,
  });

  const DISPONIBLES: FiltrosDisponibles = {
    categorias: [
      { id: 1, nombre: 'Tops' },
      { id: 2, nombre: 'Jeans' },
    ],
    talles: [
      { id: 10, nombre: 'S' },
      { id: 11, nombre: 'M' },
    ],
    colores: [{ id: 20, nombre: 'Negro', muestra: '#000000' }],
  };

  const pedidoListado = (): TestRequest =>
    backend.expectOne((r) => r.url === '/api/public/prendas');
  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const nombres = () =>
    [...pantalla().querySelectorAll('app-tarjeta p:first-child')].map((p) => p.textContent?.trim());
  const boton = (nombre: string, dentro: ParentNode = pantalla()) =>
    [...dentro.querySelectorAll('button')].find((b) => b.textContent?.trim() === nombre);
  const pestana = (nombre: string) =>
    boton(nombre, pantalla().querySelector('[role="group"][aria-label="Categoría"]')!)!;
  const url = () => TestBed.inject(Router).url;
  const estable = () => harness.fixture.whenStable();
  const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

  beforeAll(simularDialogo);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'prendas', component: Grilla },
          { path: 'prendas/:id', children: [] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  /** Abre la grilla en esa URL y contesta las opciones de filtro y la primera página. */
  async function abrir(direccion: string, primera: Pagina<TarjetaCatalogo>) {
    harness = await RouterTestingHarness.create(direccion);
    await estable();
    backend.expectOne('/api/public/filtros').flush(DISPONIBLES);
    pedidoListado().flush(primera);
    await estable();
  }

  it('muestra tarjetas grises mientras carga y después las prendas', async () => {
    harness = await RouterTestingHarness.create('/prendas');
    await estable();
    expect(pantalla().querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    backend.expectOne('/api/public/filtros').flush(DISPONIBLES);
    pedidoListado().flush(
      pagina([tarjeta(1), tarjeta(2, { nombre: 'Top morley', precio: 18500 })]),
    );
    await estable();

    expect(nombres()).toEqual(['Prenda 1', 'Top morley']);
    expect(texto()).toContain('$ 18.500');
    const foto = pantalla().querySelector('img')!;
    expect(foto.getAttribute('loading')).toBe('lazy');
    expect(foto.getAttribute('alt')).toBe('Prenda 1');
    expect(foto.getAttribute('width')).toBeTruthy();
  });

  it('marca las prendas sin stock', async () => {
    await abrir('/prendas', pagina([tarjeta(1), tarjeta(2, { sinStock: true })]));

    const tarjetas = pantalla().querySelectorAll('app-tarjeta');
    expect(tarjetas[1].textContent).toContain('Sin stock');
    expect(tarjetas[0].textContent).not.toContain('Sin stock');
  });

  it('"Ver más" suma la página siguiente debajo y desaparece al final', async () => {
    await abrir('/prendas', pagina([tarjeta(1)], 0, false));

    boton('Ver más prendas')!.click();
    await estable();
    const segunda = pedidoListado();
    expect(segunda.request.params.get('page')).toBe('1');
    segunda.flush(pagina([tarjeta(2)], 1, true));
    await estable();

    expect(nombres()).toEqual(['Prenda 1', 'Prenda 2']);
    expect(boton('Ver más prendas')).toBeUndefined();
  });

  it('si falla, muestra el error y "Reintentar" vuelve a pedir', async () => {
    harness = await RouterTestingHarness.create('/prendas');
    await estable();
    backend.expectOne('/api/public/filtros').flush(DISPONIBLES);
    pedidoListado().flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(pantalla().querySelector('[role="alert"]')?.textContent).toContain('No pudimos cargar');

    boton('Reintentar')!.click();
    await estable();
    pedidoListado().flush(pagina([tarjeta(1)]));
    await estable();

    expect(nombres()).toEqual(['Prenda 1']);
  });

  it('al cambiar los filtros no queda el error ni el "Cargando…" de "Ver más"', async () => {
    await abrir('/prendas', pagina([tarjeta(1)], 0, false));

    // "Ver más" falla, y la clienta toca otra categoría
    boton('Ver más prendas')!.click();
    await estable();
    pedidoListado().flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(texto()).toContain('No pudimos cargar más prendas');

    pestana('Tops').click();
    await estable();
    pedidoListado().flush(pagina([tarjeta(3)], 0, false));
    await estable();
    expect(texto()).not.toContain('No pudimos cargar más prendas');

    // "Ver más" queda cargando, la clienta toca otra categoría, y el pedido viejo falla tarde
    boton('Ver más prendas')!.click();
    await estable();
    const viejo = pedidoListado();
    pestana('Jeans').click();
    await estable();
    const nuevo = backend.match((r) => r.url === '/api/public/prendas').at(-1)!;
    nuevo.flush(pagina([tarjeta(4)], 0, false));
    await estable();
    expect(boton('Ver más prendas')?.disabled).toBe(false);

    viejo.flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(nombres()).toEqual(['Prenda 4']);
    expect(texto()).not.toContain('No pudimos cargar más prendas');
    expect(boton('Ver más prendas')?.disabled).toBe(false);
  });

  it('lee los filtros de la URL y los manda al backend', async () => {
    harness = await RouterTestingHarness.create(
      '/prendas?categoriaId=2&talleId=10&talleId=11&orden=precio-asc&q=top',
    );
    await estable();
    backend.expectOne('/api/public/filtros').flush(DISPONIBLES);
    const pedido = pedidoListado();
    pedido.flush(pagina([tarjeta(1)]));
    await estable();

    expect(pedido.request.params.get('categoriaId')).toBe('2');
    expect(pedido.request.params.getAll('talleId')).toEqual(['10', '11']);
    expect(pedido.request.params.get('orden')).toBe('precio-asc');
    expect(pedido.request.params.get('q')).toBe('top');
    expect(pestana('Jeans').getAttribute('aria-pressed')).toBe('true');
    expect(pantalla().querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('top');
    expect(pantalla().querySelector<HTMLSelectElement>('select')!.value).toBe('precio-asc');
  });

  it('tocar una categoría la escribe en la URL y vuelve a pedir', async () => {
    await abrir('/prendas', pagina([tarjeta(1)]));

    pestana('Tops').click();
    await estable();

    expect(url()).toBe('/prendas?categoriaId=1');
    expect(pedidoListado().request.params.get('categoriaId')).toBe('1');

    pestana('Todo').click();
    await estable();
    expect(url()).toBe('/prendas');
    expect(pedidoListado().request.params.has('categoriaId')).toBe(false);
  });

  it('el buscador espera a que se deje de escribir y el orden va a la URL', async () => {
    await abrir('/prendas', pagina([tarjeta(1)]));

    const buscador = pantalla().querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'camperon';
    buscador.dispatchEvent(new Event('input'));
    expect(url()).toBe('/prendas'); // todavía no: está escribiendo
    await vi.waitFor(() => expect(url()).toBe('/prendas?q=camperon'));
    await estable();
    pedidoListado().flush(pagina([]));

    const orden = pantalla().querySelector<HTMLSelectElement>('select')!;
    orden.value = 'precio-desc';
    orden.dispatchEvent(new Event('change'));
    await estable();
    expect(url()).toBe('/prendas?q=camperon&orden=precio-desc');
    pedidoListado().flush(pagina([]));
  });

  it('si se tocó otra pantalla justo después de escribir, la búsqueda no cancela el cambio de pantalla', async () => {
    await abrir('/prendas', pagina([tarjeta(1)]));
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

  it('sin resultados muestra el mensaje y "Limpiar filtros" deja el orden', async () => {
    await abrir('/prendas?categoriaId=1&talleId=10&orden=precio-asc', pagina([]));

    expect(texto()).toContain('No encontramos prendas con estos filtros');

    boton('Limpiar filtros')!.click();
    await estable();

    expect(url()).toBe('/prendas?orden=precio-asc');
    pedidoListado().flush(pagina([tarjeta(1)]));
  });

  it('el panel de filtros elige talles y colores, y "Ver prendas" los escribe en la URL', async () => {
    await abrir('/prendas?talleId=10', pagina([tarjeta(1)]));

    const abrirPanel = boton('Filtrar (1)')!;
    abrirPanel.click();
    await estable();
    const dialogo = pantalla().querySelector('dialog')!;
    expect(dialogo.open).toBe(true);
    // Lo que ya estaba aplicado viene elegido
    expect(boton('S', dialogo)!.getAttribute('aria-pressed')).toBe('true');

    boton('M', dialogo)!.click();
    dialogo.querySelector<HTMLButtonElement>('button[aria-label="Negro"]')!.click();
    await estable();
    boton('Ver prendas', dialogo)!.click();
    await estable();

    expect(dialogo.open).toBe(false);
    expect(url()).toBe('/prendas?talleId=10&talleId=11&colorId=20');
    const pedido = pedidoListado();
    expect(pedido.request.params.getAll('talleId')).toEqual(['10', '11']);
    expect(pedido.request.params.getAll('colorId')).toEqual(['20']);
    pedido.flush(pagina([tarjeta(1)]));
    await estable();
    expect(boton('Filtrar (3)')).toBeTruthy();
  });

  it('en la columna de la computadora, cada toque se aplica en el momento (CA-30)', async () => {
    await abrir('/prendas?talleId=10', pagina([tarjeta(1)]));
    const columna = pantalla().querySelector('app-opciones-filtro')!;
    expect(columna.closest('dialog')).toBeNull();

    boton('Negro', columna)!.click();
    await estable();

    expect(url()).toBe('/prendas?talleId=10&colorId=20');
    pedidoListado().flush(pagina([tarjeta(1)]));
    await estable();
    expect(boton('Negro', columna)!.getAttribute('aria-pressed')).toBe('true');
    expect(pantalla().querySelector('[role="status"]')?.textContent).toBe('1 prenda');
  });

  it('si la búsqueda se borra desde afuera (la barra), el buscador también se vacía', async () => {
    await abrir('/prendas?q=top', pagina([tarjeta(1)]));
    const buscador = pantalla().querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(buscador.value).toBe('top');

    await harness.navigateByUrl('/prendas');
    await estable();
    pedidoListado().flush(pagina([tarjeta(1), tarjeta(2)]));
    await estable();

    expect(buscador.value).toBe('');
    await esperar(350); // la espera del buscador no vuelve a poner lo viejo ni pide de más
    expect(url()).toBe('/prendas');
  });

  it('cerrar el panel sin aplicar no cambia nada', async () => {
    await abrir('/prendas', pagina([tarjeta(1)]));

    boton('Filtrar')!.click();
    await estable();
    const dialogo = pantalla().querySelector('dialog')!;
    boton('M', dialogo)!.click();
    boton('Cerrar', dialogo)!.click();
    await estable();

    expect(dialogo.open).toBe(false);
    expect(url()).toBe('/prendas');
  });

  it('al volver del detalle con los mismos filtros muestra lo ya cargado sin pedir nada', async () => {
    await abrir('/prendas?categoriaId=1', pagina([tarjeta(1)], 0, false));
    boton('Ver más prendas')!.click();
    await estable();
    pedidoListado().flush(pagina([tarjeta(2)], 1, false));
    await estable();

    await harness.navigateByUrl('/prendas/2');
    await harness.navigateByUrl('/prendas?categoriaId=1');
    await estable();

    // Ni las opciones de filtro ni la grilla se vuelven a pedir (backend.verify lo controla)
    expect(nombres()).toEqual(['Prenda 1', 'Prenda 2']);
    expect(boton('Ver más prendas')).toBeTruthy();

    // Y "Ver más" sigue desde la página donde había quedado
    boton('Ver más prendas')!.click();
    await estable();
    const siguiente = pedidoListado();
    expect(siguiente.request.params.get('page')).toBe('2');
    siguiente.flush(pagina([tarjeta(3)], 2, true));
  });

  it('con otros filtros no usa lo guardado', async () => {
    await abrir('/prendas?categoriaId=1', pagina([tarjeta(1)]));

    await harness.navigateByUrl('/prendas/1');
    await harness.navigateByUrl('/prendas?categoriaId=2');
    await estable();

    const pedido = pedidoListado();
    expect(pedido.request.params.get('categoriaId')).toBe('2');
    pedido.flush(pagina([tarjeta(5)]));
    await estable();
    expect(nombres()).toEqual(['Prenda 5']);
  });

  describe('"Buscar" en la barra (CA-15)', () => {
    const campo = () => pantalla().querySelector<HTMLInputElement>('input[type="search"]')!;

    it('desde otra pantalla, el catálogo se abre con el buscador enfocado', async () => {
      TestBed.inject(Buscador).pedir();
      await abrir('/prendas', pagina([tarjeta(1)]));
      expect(document.activeElement).toBe(campo());

      // Es una sola vez: al volver de una prenda no se abre el teclado de nuevo
      await harness.navigateByUrl('/prendas/1');
      await harness.navigateByUrl('/prendas');
      await estable();
      expect(document.activeElement).not.toBe(campo());
    });

    it('lo que se escribió mientras se abría el catálogo queda en el buscador y se busca', async () => {
      TestBed.inject(Buscador).pedir();
      const provisorio = document.activeElement as HTMLInputElement;
      provisorio.value = 'vest';
      provisorio.dispatchEvent(new Event('input'));

      await abrir('/prendas', pagina([tarjeta(1)]));
      expect(campo().value).toBe('vest');

      await vi.waitFor(() => expect(url()).toBe('/prendas?q=vest'));
      await estable();
      pedidoListado().flush(pagina([tarjeta(2)]));
      await estable();
      expect(campo().value).toBe('vest');
    });

    it('si ya está en el catálogo, sube al buscador y conserva los filtros', async () => {
      await abrir('/prendas?categoriaId=1', pagina([tarjeta(1)]));
      const subir = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition');

      TestBed.inject(Buscador).pedir(); // sin esperar: iOS solo abre el teclado en el mismo toque

      expect(document.activeElement).toBe(campo());
      expect(subir).toHaveBeenCalledWith([0, 0]);
      expect(url()).toBe('/prendas?categoriaId=1');
    });
  });
});

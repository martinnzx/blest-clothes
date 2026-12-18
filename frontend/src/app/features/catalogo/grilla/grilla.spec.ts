import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Pagina } from '../../../core/api/pagina';
import { TarjetaCatalogo } from '../catalogo-api';
import { Grilla } from './grilla';

describe('Grilla del catálogo', () => {
  let fixture: ComponentFixture<Grilla>;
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

  const pedidoListado = (): TestRequest =>
    backend.expectOne((r) => r.url === '/api/public/prendas');
  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const nombres = () =>
    [...pantalla().querySelectorAll('app-tarjeta p:first-child')].map((p) => p.textContent?.trim());
  const boton = (nombre: string) =>
    [...pantalla().querySelectorAll('button')].find((b) => b.textContent?.trim() === nombre);
  const estable = () => fixture.whenStable();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function abrir(primera: Pagina<TarjetaCatalogo>) {
    fixture = TestBed.createComponent(Grilla);
    await estable();
    pedidoListado().flush(primera);
    await estable();
  }

  it('muestra tarjetas grises mientras carga y después las prendas', async () => {
    fixture = TestBed.createComponent(Grilla);
    await estable();
    expect(pantalla().querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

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
    await abrir(pagina([tarjeta(1), tarjeta(2, { sinStock: true })]));

    expect(pantalla().querySelectorAll('app-tarjeta')[1].textContent).toContain('Sin stock');
    expect(pantalla().querySelectorAll('app-tarjeta')[0].textContent).not.toContain('Sin stock');
  });

  it('"Ver más" suma la página siguiente debajo y desaparece al final', async () => {
    await abrir(pagina([tarjeta(1)], 0, false));

    boton('Ver más')!.click();
    await estable();
    const segunda = pedidoListado();
    expect(segunda.request.params.get('page')).toBe('1');
    segunda.flush(pagina([tarjeta(2)], 1, true));
    await estable();

    expect(nombres()).toEqual(['Prenda 1', 'Prenda 2']);
    expect(boton('Ver más')).toBeUndefined();
  });

  it('si falla, muestra el error y "Reintentar" vuelve a pedir', async () => {
    fixture = TestBed.createComponent(Grilla);
    await estable();
    pedidoListado().flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(pantalla().querySelector('[role="alert"]')?.textContent).toContain('No pudimos cargar');

    boton('Reintentar')!.click();
    await estable();
    pedidoListado().flush(pagina([tarjeta(1)]));
    await estable();

    expect(nombres()).toEqual(['Prenda 1']);
  });
});

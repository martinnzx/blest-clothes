import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { Pagina } from '../../../../core/api/pagina';
import { ResumenVentas, VentaTarjeta, VentasApi } from '../ventas-api';
import { Lista } from './lista';

describe('Lista de ventas', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const tarjeta = (id: number, cambios: Partial<VentaTarjeta> = {}): VentaTarjeta => ({
    id,
    fecha: '2026-12-21',
    total: 18000,
    unidades: 1,
    anulada: false,
    ...cambios,
  });

  const pagina = (
    contenido: VentaTarjeta[],
    numero = 0,
    ultima = true,
    total = contenido.length,
  ): Pagina<VentaTarjeta> => ({
    contenido,
    pagina: numero,
    tamanio: 20,
    totalElementos: total,
    ultima,
  });

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => harness.fixture.whenStable();
  const url = () => TestBed.inject(Router).url;

  async function abrir(ruta = '/admin/ventas') {
    harness = await RouterTestingHarness.create(ruta);
    await estable();
  }

  async function responderPeriodo(
    esperado: string,
    pag: Pagina<VentaTarjeta>,
    resumen: ResumenVentas,
  ) {
    const reqLista = backend.expectOne((r) => r.url === '/api/admin/ventas');
    expect(reqLista.request.params.get('periodo')).toBe(esperado);
    expect(reqLista.request.params.get('page')).toBe('0');
    const reqResumen = backend.expectOne((r) => r.url === '/api/admin/ventas/resumen');
    expect(reqResumen.request.params.get('periodo')).toBe(esperado);

    reqLista.flush(pag);
    reqResumen.flush(resumen);
    await estable();
  }

  function pestanaPeriodo(etiqueta: string): HTMLButtonElement {
    const grupo = pantalla().querySelector('[role="group"][aria-label="Período"]')!;
    return [...grupo.querySelectorAll('button')].find((b) => b.textContent?.trim() === etiqueta)!;
  }

  function tocarPeriodo(etiqueta: string) {
    pestanaPeriodo(etiqueta).click();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/ventas', component: Lista },
          { path: 'admin/ventas/nueva', children: [] },
          { path: 'admin/ventas/:id', children: [] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('arranca en Hoy, muestra resumen y tarjetas (incluyendo anuladas con total tachado)', async () => {
    await abrir();
    await responderPeriodo(
      'hoy',
      pagina([
        tarjeta(10, { total: 36000, unidades: 2 }),
        tarjeta(9, { total: 18000, unidades: 1, anulada: true }),
      ]),
      { cantidad: 1, total: 36000 },
    );

    const resumen = pantalla().querySelector('p[role=status]')!;
    expect(resumen.textContent).toContain('$ 36.000');
    expect(resumen.textContent).toContain('1 venta');
    const items = [...pantalla().querySelectorAll('li')];
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('2 prendas');
    expect(items[0].textContent).toContain('$ 36.000');
    expect(items[0].querySelector('a')!.getAttribute('href')).toBe('/admin/ventas/10');

    expect(items[1].textContent).toContain('1 prenda, anulada');
    expect(items[1].querySelector('.line-through')?.textContent).toContain('$ 18.000');
  });

  it('cambia de período y vuelve a pedir lista y resumen', async () => {
    await abrir();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    tocarPeriodo('Este mes');
    await estable();
    await responderPeriodo('mes', pagina([tarjeta(1), tarjeta(2), tarjeta(3)]), {
      cantidad: 3,
      total: 54000,
    });

    expect(texto()).toContain('3 ventas');
    expect(texto()).toContain('$ 54.000');
  });

  it('abre con el período de la URL (?periodo=mes) y marca esa pestaña', async () => {
    await abrir('/admin/ventas?periodo=mes');
    await responderPeriodo('mes', pagina([tarjeta(1)]), { cantidad: 1, total: 18000 });

    expect(pestanaPeriodo('Este mes').getAttribute('aria-pressed')).toBe('true');
    expect(pestanaPeriodo('Hoy').getAttribute('aria-pressed')).toBe('false');
  });

  it('si el período de la URL no es válido cae en Hoy', async () => {
    await abrir('/admin/ventas?periodo=cualquiera');
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    expect(pestanaPeriodo('Hoy').getAttribute('aria-pressed')).toBe('true');
  });

  it('tocar "Esta semana" actualiza la URL a ?periodo=semana y navegar sin parámetro vuelve a Hoy', async () => {
    await abrir();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    tocarPeriodo('Esta semana');
    await estable();
    expect(url()).toBe('/admin/ventas?periodo=semana');
    await responderPeriodo('semana', pagina([]), { cantidad: 0, total: 0 });

    await harness.navigateByUrl('/admin/ventas');
    await estable();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });
    expect(pestanaPeriodo('Hoy').getAttribute('aria-pressed')).toBe('true');
  });

  it('"Ver más" trae la siguiente página y la suma abajo', async () => {
    await abrir();
    await responderPeriodo('hoy', pagina([tarjeta(2, { fecha: '2025-12-19' })], 0, false, 2), {
      cantidad: 2,
      total: 36000,
    });

    const verMas = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ver más'),
    )!;
    verMas.click();
    await estable();

    const req = backend.expectOne((r) => r.url === '/api/admin/ventas');
    expect(req.request.params.get('periodo')).toBe('hoy');
    expect(req.request.params.get('page')).toBe('1');
    req.flush(pagina([tarjeta(1, { fecha: '2025-12-19' })], 1, true, 2));
    await estable();

    expect(pantalla().querySelectorAll('li')).toHaveLength(2);
    // El día quedó cortado entre las dos páginas, y no se repite (CA-48 del rediseño)
    expect([...pantalla().querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      'Viernes 19 de diciembre de 2025',
    ]);
    expect(texto()).not.toContain('Ver más');
  });

  it('muestra mensaje cuando no hay ventas en el período', async () => {
    await abrir();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    expect(texto()).toContain('No hay ventas registradas en este período.');

    tocarPeriodo('Todas');
    await estable();
    await responderPeriodo('todas', pagina([]), { cantidad: 0, total: 0 });
    expect(texto()).toContain('Todavía no registraste ventas.');
  });

  it('si falla la carga muestra el error y "Reintentar" vuelve a pedir', async () => {
    await abrir();

    backend
      .expectOne((r) => r.url === '/api/admin/ventas')
      .flush(null, { status: 500, statusText: 'Error' });
    expect(backend.expectOne((r) => r.url === '/api/admin/ventas/resumen').cancelled).toBe(true);
    await estable();

    expect(texto()).toContain('No pudimos cargar las ventas');

    [...pantalla().querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Reintentar'))!
      .click();
    await estable();

    await responderPeriodo('hoy', pagina([tarjeta(5)]), { cantidad: 1, total: 18000 });
    expect(pantalla().querySelectorAll('li')).toHaveLength(1);
  });

  it('se recarga si termina un registro mientras está abierta, aunque haya fallado (T10)', async () => {
    await abrir();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    TestBed.inject(VentasApi)
      .registrar({ clave: 'c', fecha: '2026-12-21', total: 1, medioPago: null, lineas: [] })
      .subscribe({ error: () => undefined });
    backend
      .expectOne({ method: 'POST', url: '/api/admin/ventas' })
      .error(new ProgressEvent('error'));
    await estable();

    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });
  });

  it('descarta un "Ver más" pedido antes de una recarga', async () => {
    await abrir();
    const venta = { id: 5, fecha: '2026-12-21', total: 777, unidades: 1, anulada: false };
    await responderPeriodo(
      'hoy',
      { ...pagina([{ ...venta, id: 6, total: 100 }]), ultima: false },
      { cantidad: 1, total: 100 },
    );
    [...pantalla().querySelectorAll('button')]
      .find((b: HTMLButtonElement) => b.textContent?.includes('Ver más'))!
      .click();
    const vieja = backend.expectOne((r) => r.params.get('page') === '1');

    TestBed.inject(VentasApi).anular(9).subscribe();
    backend.expectOne('/api/admin/ventas/9/anulacion').flush({});
    await estable();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });
    vieja.flush(pagina([venta]));
    await estable();

    expect(texto()).not.toContain('777');
  });
});

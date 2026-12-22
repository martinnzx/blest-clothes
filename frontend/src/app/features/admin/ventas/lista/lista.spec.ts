import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Pagina } from '../../../../core/api/pagina';
import { ResumenVentas, VentaTarjeta, VentasApi } from '../ventas-api';
import { Lista } from './lista';

describe('Lista de ventas', () => {
  let fixture: ComponentFixture<Lista>;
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

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();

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

  function tocarPeriodo(etiqueta: string) {
    const grupo = pantalla().querySelector('[role="group"][aria-label="Período"]')!;
    [...grupo.querySelectorAll('button')].find((b) => b.textContent?.trim() === etiqueta)!.click();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('arranca en Hoy, muestra resumen y tarjetas (incluyendo anuladas con total tachado)', async () => {
    fixture = TestBed.createComponent(Lista);
    await estable();
    await responderPeriodo(
      'hoy',
      pagina([
        tarjeta(10, { total: 36000, unidades: 2 }),
        tarjeta(9, { total: 18000, unidades: 1, anulada: true }),
      ]),
      { cantidad: 1, total: 36000 },
    );

    expect(texto()).toContain('1 venta · $ 36.000');
    const items = [...pantalla().querySelectorAll('li')];
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('21/12/2026');
    expect(items[0].textContent).toContain('2 prendas');
    expect(items[0].textContent).toContain('$ 36.000');
    expect(items[0].querySelector('a')!.getAttribute('href')).toBe('/admin/ventas/10');

    expect(items[1].textContent).toContain('Anulada');
    expect(items[1].textContent).toContain('1 prenda');
    expect(items[1].querySelector('.line-through')?.textContent).toContain('$ 18.000');
  });

  it('cambia de período y vuelve a pedir lista y resumen', async () => {
    fixture = TestBed.createComponent(Lista);
    await estable();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    tocarPeriodo('Este mes');
    await estable();
    await responderPeriodo('mes', pagina([tarjeta(1), tarjeta(2), tarjeta(3)]), {
      cantidad: 3,
      total: 54000,
    });

    expect(texto()).toContain('3 ventas · $ 54.000');
  });

  it('"Ver más" trae la siguiente página y la suma abajo', async () => {
    fixture = TestBed.createComponent(Lista);
    await estable();
    await responderPeriodo('hoy', pagina([tarjeta(2)], 0, false, 2), { cantidad: 2, total: 36000 });

    const verMas = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ver más'),
    )!;
    verMas.click();
    await estable();

    const req = backend.expectOne((r) => r.url === '/api/admin/ventas');
    expect(req.request.params.get('periodo')).toBe('hoy');
    expect(req.request.params.get('page')).toBe('1');
    req.flush(pagina([tarjeta(1)], 1, true, 2));
    await estable();

    expect(pantalla().querySelectorAll('li')).toHaveLength(2);
    expect(texto()).not.toContain('Ver más');
  });

  it('muestra mensaje cuando no hay ventas en el período', async () => {
    fixture = TestBed.createComponent(Lista);
    await estable();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });

    expect(texto()).toContain('No hay ventas registradas en este período.');

    tocarPeriodo('Todas');
    await estable();
    await responderPeriodo('todas', pagina([]), { cantidad: 0, total: 0 });
    expect(texto()).toContain('Todavía no registraste ventas.');
  });

  it('si falla la carga muestra el error y "Reintentar" vuelve a pedir', async () => {
    fixture = TestBed.createComponent(Lista);
    await estable();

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
    fixture = TestBed.createComponent(Lista);
    await estable();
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
    fixture = TestBed.createComponent(Lista);
    await estable();
    const venta = { id: 5, fecha: '2026-12-21', total: 777, unidades: 1, anulada: false };
    await responderPeriodo(
      'hoy',
      { ...pagina([{ ...venta, id: 6, total: 100 }]), ultima: false },
      { cantidad: 1, total: 100 },
    );
    [...fixture.nativeElement.querySelectorAll('button')]
      .find((b: HTMLButtonElement) => b.textContent?.includes('Ver más'))
      .click();
    const vieja = backend.expectOne((r) => r.params.get('page') === '1');

    TestBed.inject(VentasApi).anular(9).subscribe();
    backend.expectOne('/api/admin/ventas/9/anulacion').flush({});
    await estable();
    await responderPeriodo('hoy', pagina([]), { cantidad: 0, total: 0 });
    vieja.flush(pagina([venta]));
    await estable();

    expect(fixture.nativeElement.textContent).not.toContain('777');
  });
});

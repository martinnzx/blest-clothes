import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';

import { ESPERA_MAXIMA } from '../../../core/api/espera';
import { PedidoVenta, VentasApi } from './ventas-api';

describe('VentasApi', () => {
  let api: VentasApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(VentasApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('registra una venta enviando el pedido al POST', () => {
    const pedido: PedidoVenta = {
      clave: '0b8e7b10-0000-4000-8000-000000000001',
      fecha: '2026-12-21',
      total: 30000,
      medioPago: 'EFECTIVO',
      lineas: [{ varianteId: 12, cantidad: 2 }],
    };

    api.registrar(pedido).subscribe();

    const req = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    expect(req.request.body).toEqual(pedido);
    req.flush({});
  });

  it('lista ventas y consulta el resumen con período y página', () => {
    api.listar('semana', 1).subscribe();
    const lista = backend.expectOne((r) => r.url === '/api/admin/ventas');
    expect(lista.request.method).toBe('GET');
    expect(lista.request.params.get('periodo')).toBe('semana');
    expect(lista.request.params.get('page')).toBe('1');
    lista.flush({ contenido: [], pagina: 1, tamanio: 20, totalElementos: 0, ultima: true });

    api.resumen('mes').subscribe();
    const resumen = backend.expectOne((r) => r.url === '/api/admin/ventas/resumen');
    expect(resumen.request.method).toBe('GET');
    expect(resumen.request.params.get('periodo')).toBe('mes');
    resumen.flush({ cantidad: 0, total: 0 });
  });

  it('consulta el detalle y anula una venta en sus URLs', () => {
    api.detalle(42).subscribe();
    backend.expectOne({ method: 'GET', url: '/api/admin/ventas/42' }).flush({});

    api.anular(42).subscribe();
    backend.expectOne({ method: 'POST', url: '/api/admin/ventas/42/anulacion' }).flush({});
  });

  it('si la conexión queda colgada, corta la espera y avisa que algo pudo cambiar', () => {
    vi.useFakeTimers();
    const antes = api.cambios();
    let error: unknown;
    api.anular(1).subscribe({ error: (e: unknown) => (error = e) });
    const pedido = backend.expectOne('/api/admin/ventas/1/anulacion');

    vi.advanceTimersByTime(ESPERA_MAXIMA);

    expect(error).toBeInstanceOf(TimeoutError);
    expect(pedido.cancelled).toBe(true);
    expect(api.cambios()).toBe(antes + 1);
    vi.useRealTimers();
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { PrendasApi, formatearPrecio } from './prendas-api';

describe('PrendasApi', () => {
  let api: PrendasApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PrendasApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('el listado sin filtros manda solo la página', () => {
    api.listar({ q: '  ', categoriaId: null, activa: null }, 0).subscribe();

    const pedido = backend.expectOne((r) => r.url === '/api/admin/prendas');
    expect(pedido.request.params.keys()).toEqual(['page']);
  });

  it('el listado manda los filtros que tienen valor', () => {
    api.listar({ q: ' camperon ', categoriaId: 3, activa: false }, 2).subscribe();

    const params = backend.expectOne((r) => r.url === '/api/admin/prendas').request.params;
    expect(params.get('q')).toBe('camperon');
    expect(params.get('categoriaId')).toBe('3');
    expect(params.get('activa')).toBe('false');
    expect(params.get('page')).toBe('2');
  });

  it('avisa en "cambios" al terminar una escritura, bien o mal, y no al leer', () => {
    api.detalle(7).subscribe();
    backend.expectOne('/api/admin/prendas/7').flush({});
    expect(api.cambios()).toBe(0);

    api.cambiarActiva(7, false).subscribe();
    const pedido = backend.expectOne('/api/admin/prendas/7/activa');
    expect(api.cambios()).toBe(0); // todavía viaja
    pedido.flush({});
    expect(api.cambios()).toBe(1);

    api.borrar(7).subscribe({ error: () => undefined });
    backend.expectOne('/api/admin/prendas/7').error(new ProgressEvent('error'));
    expect(api.cambios()).toBe(2);
  });

  it('activar, variantes y fotos van a sus URLs', () => {
    api.cambiarActiva(7, true).subscribe();
    expect(
      backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/activa' }).request.body,
    ).toEqual({ activa: true });

    api.agregarVariante(7, 1, 2, 5).subscribe();
    expect(
      backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/variantes' }).request.body,
    ).toEqual({
      talleId: 1,
      colorId: 2,
      stock: 5,
    });

    api.cambiarStock(7, 10, 0, 3).subscribe();
    expect(
      backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' }).request.body,
    ).toEqual({ stock: 0, stockAnterior: 3 });

    api.ordenarFotos(7, [3, 1]).subscribe();
    expect(
      backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/fotos/orden' }).request.body,
    ).toEqual({ ids: [3, 1] });
  });

  it('la foto viaja como multipart en el campo "archivo"', () => {
    api.subirFoto(7, new Blob(['x'], { type: 'image/jpeg' })).subscribe();

    const cuerpo = backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/fotos' }).request
      .body as FormData;
    expect(cuerpo.get('archivo')).toBeInstanceOf(Blob);
  });

  it('formatea el precio en pesos', () => {
    expect(formatearPrecio(18000)).toBe('$ 18.000');
  });
});

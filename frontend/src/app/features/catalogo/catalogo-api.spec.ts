import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CatalogoApi } from './catalogo-api';
import { SIN_FILTROS } from './filtros-url';

describe('CatalogoApi', () => {
  let api: CatalogoApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(CatalogoApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('sin filtros manda solo la página (el orden por defecto no viaja)', () => {
    api.listar({ ...SIN_FILTROS, q: '  ' }, 0).subscribe();

    const pedido = backend.expectOne((r) => r.url === '/api/public/prendas');
    expect(pedido.request.params.keys()).toEqual(['page']);
    expect(pedido.request.headers.has('Authorization')).toBe(false);
  });

  it('repite talleId y colorId una vez por cada elegido', () => {
    api
      .listar(
        {
          q: ' camperon ',
          categoriaId: 3,
          talleIds: [1, 4],
          colorIds: [2],
          orden: 'precio-asc',
        },
        1,
      )
      .subscribe();

    const params = backend.expectOne((r) => r.url === '/api/public/prendas').request.params;
    expect(params.get('q')).toBe('camperon');
    expect(params.get('categoriaId')).toBe('3');
    expect(params.getAll('talleId')).toEqual(['1', '4']);
    expect(params.getAll('colorId')).toEqual(['2']);
    expect(params.get('orden')).toBe('precio-asc');
    expect(params.get('page')).toBe('1');
  });

  it('el detalle y los filtros van a sus URLs', () => {
    api.detalle(7).subscribe();
    backend.expectOne({ method: 'GET', url: '/api/public/prendas/7' });

    api.filtros().subscribe();
    backend.expectOne({ method: 'GET', url: '/api/public/filtros' });
  });
});

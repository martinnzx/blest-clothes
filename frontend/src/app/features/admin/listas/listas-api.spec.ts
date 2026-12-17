import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ListasApi } from './listas-api';

describe('ListasApi', () => {
  let api: ListasApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ListasApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('categorías: listar, crear, renombrar y borrar', () => {
    api.categorias().subscribe();
    expect(backend.expectOne({ method: 'GET', url: '/api/admin/categorias' })).toBeTruthy();

    api.crearCategoria('Tops').subscribe();
    expect(
      backend.expectOne({ method: 'POST', url: '/api/admin/categorias' }).request.body,
    ).toEqual({ nombre: 'Tops' });

    api.renombrarCategoria(3, 'Remeras').subscribe();
    expect(
      backend.expectOne({ method: 'PUT', url: '/api/admin/categorias/3' }).request.body,
    ).toEqual({ nombre: 'Remeras' });

    api.borrarCategoria(3).subscribe();
    backend.expectOne({ method: 'DELETE', url: '/api/admin/categorias/3' });
  });

  it('talles: el reordenamiento manda todos los ids en orden', () => {
    api.ordenarTalles([3, 1, 2]).subscribe();

    expect(
      backend.expectOne({ method: 'PUT', url: '/api/admin/talles/orden' }).request.body,
    ).toEqual({ ids: [3, 1, 2] });
  });

  it('colores: crear y editar mandan el nombre y la muestra', () => {
    api.crearColor('Uva', '#5B2A5E').subscribe();
    expect(backend.expectOne({ method: 'POST', url: '/api/admin/colores' }).request.body).toEqual({
      nombre: 'Uva',
      hex: '#5B2A5E',
    });

    api.editarColor(4, 'Uva', '#5B2A5F').subscribe();
    backend.expectOne({ method: 'PUT', url: '/api/admin/colores/4' });
  });
});

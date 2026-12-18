import { TestBed } from '@angular/core/testing';

import { CatalogoEstado } from './catalogo-estado';

describe('CatalogoEstado', () => {
  let memoria: CatalogoEstado;

  beforeEach(() => {
    memoria = TestBed.inject(CatalogoEstado);
  });

  it('devuelve lo guardado solo para los mismos filtros', () => {
    expect(memoria.grilla('a')).toBeNull();
    expect(memoria.vinoDeLaGrilla()).toBe(false);

    const guardada = { clave: 'a', tarjetas: [], pagina: 2, ultima: false };
    memoria.guardarGrilla(guardada);

    expect(memoria.grilla('a')).toEqual(guardada);
    expect(memoria.grilla('b')).toBeNull();
    expect(memoria.vinoDeLaGrilla()).toBe(true);
  });

  it('recuerda las opciones de filtro', () => {
    const disponibles = { categorias: [{ id: 1, nombre: 'Tops' }], talles: [], colores: [] };
    memoria.guardarFiltrosDisponibles(disponibles);

    expect(memoria.filtrosDisponibles()).toEqual(disponibles);
  });
});

import { convertToParamMap } from '@angular/router';

import { idDeUrl } from '../../shared/id-de-url';
import { SIN_FILTROS, aUrl, cantidadDeFiltros, clave, desdeUrl, hayFiltros } from './filtros-url';

describe('Filtros en la URL', () => {
  it('lee todos los filtros de la URL', () => {
    const filtros = desdeUrl(
      convertToParamMap({
        q: ' top ',
        categoriaId: '3',
        talleId: ['1', '2'],
        colorId: '5',
        orden: 'precio-desc',
      }),
    );

    expect(filtros).toEqual({
      q: 'top',
      categoriaId: 3,
      talleIds: [1, 2],
      colorIds: [5],
      orden: 'precio-desc',
    });
  });

  it('ignora lo que no entiende en vez de romperse', () => {
    const filtros = desdeUrl(
      convertToParamMap({ categoriaId: 'tops', talleId: ['x', '2', '2'], orden: 'baratas' }),
    );

    expect(filtros).toEqual({ ...SIN_FILTROS, talleIds: [2] });
  });

  it('un id solo vale si es un entero positivo que el backend acepta', () => {
    expect(idDeUrl('7')).toBe(7);
    expect(idDeUrl('12abc')).toBeNull();
    expect(idDeUrl('0')).toBeNull();
    expect(idDeUrl('-3')).toBeNull();
    expect(idDeUrl('99999999999999999999')).toBeNull(); // no entra en un Long
    expect(idDeUrl(null)).toBeNull();

    const filtros = desdeUrl(
      convertToParamMap({ categoriaId: '99999999999999999999', colorId: ['0', '5'] }),
    );
    expect(filtros).toEqual({ ...SIN_FILTROS, colorIds: [5] });
  });

  it('escribe solo lo que tiene valor y es reversible', () => {
    expect(aUrl(SIN_FILTROS)).toEqual({});

    const filtros = {
      q: 'top',
      categoriaId: 3,
      talleIds: [1, 2],
      colorIds: [],
      orden: 'precio-asc' as const,
    };
    const params = aUrl(filtros);
    expect(params).toEqual({ q: 'top', categoriaId: 3, talleId: [1, 2], orden: 'precio-asc' });

    const comoTexto = Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v.map(String) : String(v)]),
    );
    expect(desdeUrl(convertToParamMap(comoTexto))).toEqual(filtros);
  });

  it('la clave no depende del orden de los ids ni de las mayúsculas', () => {
    const a = { ...SIN_FILTROS, q: 'Top', talleIds: [2, 1] };
    const b = { ...SIN_FILTROS, q: 'top', talleIds: [1, 2] };

    expect(clave(a)).toBe(clave(b));
    expect(clave(a)).not.toBe(clave({ ...b, orden: 'precio-asc' }));
  });

  it('cuenta los talles y colores, y el orden no cuenta como filtro', () => {
    const filtros = { ...SIN_FILTROS, talleIds: [1, 2], colorIds: [3] };

    expect(cantidadDeFiltros(filtros)).toBe(3);
    expect(hayFiltros(filtros)).toBe(true);
    expect(hayFiltros({ ...SIN_FILTROS, orden: 'precio-asc' })).toBe(false);
    expect(hayFiltros({ ...SIN_FILTROS, categoriaId: 1 })).toBe(true);
  });
});

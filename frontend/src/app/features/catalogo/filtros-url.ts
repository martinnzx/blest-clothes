import { ParamMap, Params } from '@angular/router';

import { FiltrosCatalogo, ORDENES, Orden } from './catalogo-api';

/**
 * La URL es la fuente de verdad de la grilla (CA-24): ?q=top&categoriaId=3&talleId=1&talleId=2&orden=precio-asc.
 * Estas funciones traducen entre la URL y los filtros, sin Angular de por medio, así se prueban solas.
 * Lo que no se entiende (un id que no es número, un orden desconocido) se ignora: un link mal
 * copiado muestra el catálogo en vez de romperse.
 */

export const SIN_FILTROS: FiltrosCatalogo = {
  q: '',
  categoriaId: null,
  talleIds: [],
  colorIds: [],
  orden: 'nuevas',
};

export function desdeUrl(params: ParamMap): FiltrosCatalogo {
  const orden = params.get('orden');
  return {
    q: params.get('q')?.trim() ?? '',
    categoriaId: idDeUrl(params.get('categoriaId')),
    talleIds: ids(params.getAll('talleId')),
    colorIds: ids(params.getAll('colorId')),
    orden: ORDENES.includes(orden as Orden) ? (orden as Orden) : 'nuevas',
  };
}

/** Solo lo que tiene valor: así la URL queda corta y "nuevas" (el orden por defecto) no se escribe. */
export function aUrl(filtros: FiltrosCatalogo): Params {
  const params: Params = {};
  if (filtros.q.trim()) params['q'] = filtros.q.trim();
  if (filtros.categoriaId !== null) params['categoriaId'] = filtros.categoriaId;
  if (filtros.talleIds.length > 0) params['talleId'] = filtros.talleIds;
  if (filtros.colorIds.length > 0) params['colorId'] = filtros.colorIds;
  if (filtros.orden !== 'nuevas') params['orden'] = filtros.orden;
  return params;
}

/**
 * Una clave que es igual para los mismos filtros, aunque los ids vengan en otro orden. Con ella,
 * CatalogoEstado sabe si al volver del detalle la grilla es la misma (CA-15).
 */
export function clave(filtros: FiltrosCatalogo): string {
  const ordenados = (lista: number[]) => [...lista].sort((a, b) => a - b).join(',');
  return [
    filtros.q.trim().toLowerCase(),
    filtros.categoriaId ?? '',
    ordenados(filtros.talleIds),
    ordenados(filtros.colorIds),
    filtros.orden,
  ].join('|');
}

/** Cuántos talles y colores hay elegidos: el número del botón "Filtros (2)" (CA-10). */
export function cantidadDeFiltros(filtros: FiltrosCatalogo): number {
  return filtros.talleIds.length + filtros.colorIds.length;
}

/** ¿Hay algo que "Limpiar filtros" pueda limpiar? El orden no cuenta: no deja a nadie sin resultados. */
export function hayFiltros(filtros: FiltrosCatalogo): boolean {
  return filtros.q !== '' || filtros.categoriaId !== null || cantidadDeFiltros(filtros) > 0;
}

/**
 * Un id de la URL: solo un entero positivo que entre sin redondeos en un número de JavaScript (y en
 * el Long del backend). Cualquier otra cosa ("12abc", "0", 20 dígitos) es null: el backend la
 * rechazaría con un 400, y la pantalla quedaría en un error que "Reintentar" no arregla.
 */
export function idDeUrl(valor: string | null): number | null {
  if (valor === null || !/^\d+$/.test(valor)) return null;
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

function ids(valores: string[]): number[] {
  return [...new Set(valores.map(idDeUrl).filter((v): v is number => v !== null))];
}

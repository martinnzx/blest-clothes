import { Observable, map } from 'rxjs';

import { ListasApi } from '../listas-api';

/** Qué lista muestra la pantalla. Lo dice la ruta (data: { tipo: 'talles' }). */
export type TipoLista = 'categorias' | 'talles' | 'colores';

/** Un elemento de cualquiera de las tres listas, con lo que la pantalla necesita. */
export interface Elemento {
  id: number;
  nombre: string;
  /** Solo los colores: la muestra en #RRGGBB. */
  hex?: string;
  /** Cuántas prendas (categorías) o variantes (talles y colores) lo usan. */
  usos: number;
}

/** Lo que cambia entre una lista y otra: los textos y a qué endpoints pegarle. */
export interface ConfigLista {
  /** "categoría", "talle", "color": para "Nueva categoría" y la confirmación de borrado. */
  singular: string;
  nuevo: string;
  /** Talles: se reordena con flechas (CA-6). */
  conOrden: boolean;
  /** Colores: tiene muestra (CA-7). */
  conMuestra: boolean;
  /** "3 prendas", "en 2 variantes"... */
  usos: (cantidad: number) => string;
  /** Por qué no se puede borrar: "la usan 3 prendas". */
  enUso: (cantidad: number) => string;
  listar: () => Observable<Elemento[]>;
  crear: (nombre: string, hex: string) => Observable<Elemento>;
  editar: (id: number, nombre: string, hex: string) => Observable<Elemento>;
  borrar: (id: number) => Observable<void>;
  ordenar?: (ids: number[]) => Observable<Elemento[]>;
}

const plural = (n: number, uno: string, varios: string) =>
  n === 1 ? `1 ${uno}` : `${n} ${varios}`;
const enVariantes = (n: number) =>
  n === 0 ? 'Sin usar' : `En ${plural(n, 'variante', 'variantes')}`;
const enUsoPorVariantes = (n: number) => (n === 1 ? 'lo usa 1 variante' : `lo usan ${n} variantes`);

/** Las pestañas, en orden. El tipo también es el final de su ruta. */
export const LISTAS: readonly { tipo: TipoLista; nombre: string }[] = [
  { tipo: 'categorias', nombre: 'Categorías' },
  { tipo: 'talles', nombre: 'Talles' },
  { tipo: 'colores', nombre: 'Colores' },
];

/** Arma la configuración de cada lista sobre ListasApi. */
export function configDe(tipo: TipoLista, api: ListasApi): ConfigLista {
  switch (tipo) {
    case 'categorias': {
      const aElemento = (c: { id: number; nombre: string; cantidadPrendas: number }): Elemento => ({
        id: c.id,
        nombre: c.nombre,
        usos: c.cantidadPrendas,
      });
      return {
        singular: 'categoría',
        nuevo: 'Nueva categoría',
        conOrden: false,
        conMuestra: false,
        usos: (n) => (n === 0 ? 'Sin prendas' : plural(n, 'prenda', 'prendas')),
        enUso: (n) => (n === 1 ? 'la usa 1 prenda' : `la usan ${n} prendas`),
        listar: () => api.categorias().pipe(map((lista) => lista.map(aElemento))),
        crear: (nombre) => api.crearCategoria(nombre).pipe(map(aElemento)),
        editar: (id, nombre) => api.renombrarCategoria(id, nombre).pipe(map(aElemento)),
        borrar: (id) => api.borrarCategoria(id),
      };
    }
    case 'talles': {
      const aElemento = (t: {
        id: number;
        nombre: string;
        cantidadVariantes: number;
      }): Elemento => ({
        id: t.id,
        nombre: t.nombre,
        usos: t.cantidadVariantes,
      });
      return {
        singular: 'talle',
        nuevo: 'Nuevo talle',
        conOrden: true,
        conMuestra: false,
        usos: enVariantes,
        enUso: enUsoPorVariantes,
        listar: () => api.talles().pipe(map((lista) => lista.map(aElemento))),
        crear: (nombre) => api.crearTalle(nombre).pipe(map(aElemento)),
        editar: (id, nombre) => api.renombrarTalle(id, nombre).pipe(map(aElemento)),
        borrar: (id) => api.borrarTalle(id),
        ordenar: (ids) => api.ordenarTalles(ids).pipe(map((lista) => lista.map(aElemento))),
      };
    }
    case 'colores': {
      const aElemento = (c: {
        id: number;
        nombre: string;
        hex: string;
        cantidadVariantes: number;
      }): Elemento => ({
        id: c.id,
        nombre: c.nombre,
        hex: c.hex,
        usos: c.cantidadVariantes,
      });
      return {
        singular: 'color',
        nuevo: 'Nuevo color',
        conOrden: false,
        conMuestra: true,
        usos: enVariantes,
        enUso: enUsoPorVariantes,
        listar: () => api.colores().pipe(map((lista) => lista.map(aElemento))),
        crear: (nombre, hex) => api.crearColor(nombre, hex).pipe(map(aElemento)),
        editar: (id, nombre, hex) => api.editarColor(id, nombre, hex).pipe(map(aElemento)),
        borrar: (id) => api.borrarColor(id),
      };
    }
  }
}

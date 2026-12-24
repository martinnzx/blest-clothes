import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { ESPERA_MAXIMA } from '../../core/api/espera';
import { Pagina } from '../../core/api/pagina';

/** El aviso de stock bajo de una variante (CA-20). El número exacto nunca llega (RN-2). */
export type AvisoStock = 'ULTIMA_UNIDAD' | 'ULTIMAS_UNIDADES';

/** Los órdenes de la grilla, como se escriben en la URL (HU-003.3). */
export type Orden = 'nuevas' | 'precio-asc' | 'precio-desc';
export const ORDENES: readonly Orden[] = ['nuevas', 'precio-asc', 'precio-desc'];

/** Una prenda en la grilla. Nunca trae el número de stock (RN-2). */
export interface TarjetaCatalogo {
  id: number;
  nombre: string;
  precio: number;
  /** La foto mediana (800 px) de la portada. */
  portadaUrl: string | null;
  /** Ninguna variante tiene stock: lleva la etiqueta "Sin stock" (CA-4). */
  sinStock: boolean;
}

export interface CategoriaInicio {
  id: number;
  nombre: string;
  /** La foto que la representa: la de su prenda más nueva con stock. */
  fotoUrl: string | null;
}

/** La pantalla de inicio. Sin datos, las listas vienen vacías. */
export interface InicioCatalogo {
  /** Todas las que tienen prendas activas, de más a menos prendas. */
  categorias: CategoriaInicio[];
  /** Hasta 5, con las sin stock al final. */
  recienLlegadas: TarjetaCatalogo[];
}

export interface FotoCatalogo {
  id: number;
  orden: number;
  url: string;
  urlMiniatura: string;
}

/** Una variante como la ve la clienta: si hay, y si quedan pocas (RN-4). */
export interface VarianteCatalogo {
  talleId: number;
  talle: string;
  talleOrden: number;
  colorId: number;
  color: string;
  /** El hex del color, para el circulito. */
  muestra: string;
  disponible: boolean;
  /** Si queda poco (RN-4): 1 = la última, 2 = las últimas. null = no hay que avisar. */
  aviso: AvisoStock | null;
}

export interface PrendaCatalogo {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  categoria: string;
  precio: number;
  /** En su orden: la primera es la portada. */
  fotos: FotoCatalogo[];
  /** Por el orden del talle y después por el nombre del color. */
  variantes: VarianteCatalogo[];
  sinStock: boolean;
}

export interface Opcion {
  id: number;
  nombre: string;
}

export interface ColorOpcion extends Opcion {
  muestra: string;
}

/** Las opciones que devuelven alguna prenda (CA-6, CA-7). */
export interface FiltrosDisponibles {
  categorias: Opcion[];
  talles: Opcion[];
  colores: ColorOpcion[];
}

/** Lo que eligió la clienta. Es lo mismo que dice la URL (CA-24): ver filtros-url.ts. */
export interface FiltrosCatalogo {
  q: string;
  categoriaId: number | null;
  talleIds: number[];
  colorIds: number[];
  orden: Orden;
}

const URL = '/api/public';

/** Las URLs del catálogo público. Ninguna lleva token: el interceptor solo lo suma en /api/admin. */
@Service()
export class CatalogoApi {
  private readonly http = inject(HttpClient);

  /**
   * Una página de 12 tarjetas. Solo viajan los filtros que tienen valor; talleId y colorId se
   * repiten una vez por cada elegido (?talleId=1&talleId=3).
   */
  listar(filtros: FiltrosCatalogo, pagina: number): Observable<Pagina<TarjetaCatalogo>> {
    let params = new HttpParams().set('page', pagina);
    if (filtros.q.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.categoriaId !== null) params = params.set('categoriaId', filtros.categoriaId);
    for (const id of filtros.talleIds) params = params.append('talleId', id);
    for (const id of filtros.colorIds) params = params.append('colorId', id);
    if (filtros.orden !== 'nuevas') params = params.set('orden', filtros.orden);
    return this.http.get<Pagina<TarjetaCatalogo>>(`${URL}/prendas`, { params });
  }

  /** Con un corte a los 30 segundos: sin él, con mala señal el inicio quedaría cargando para siempre. */
  inicio(): Observable<InicioCatalogo> {
    return this.http.get<InicioCatalogo>(`${URL}/inicio`).pipe(timeout(ESPERA_MAXIMA));
  }

  /** 404 si la prenda no existe o ya no está activa (CA-25). */
  detalle(id: number): Observable<PrendaCatalogo> {
    return this.http.get<PrendaCatalogo>(`${URL}/prendas/${id}`);
  }

  filtros(): Observable<FiltrosDisponibles> {
    return this.http.get<FiltrosDisponibles>(`${URL}/filtros`);
  }
}

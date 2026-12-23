import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { Pagina } from '../../../core/api/pagina';

/** Una prenda en el listado: lo que muestra su tarjeta (CA-28). */
export interface PrendaTarjeta {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  activa: boolean;
  stockTotal: number;
  /** La miniatura de la portada, o null si todavía no tiene fotos. */
  portadaUrl: string | null;
}

/** Los filtros del listado (CA-29, CA-30). Vacío o null = sin ese filtro. */
export interface FiltrosPrendas {
  q: string;
  categoriaId: number | null;
  activa: boolean | null;
}

export interface Variante {
  id: number;
  talle: { id: number; nombre: string };
  color: { id: number; nombre: string; hex: string };
  stock: number;
}

export interface Foto {
  id: number;
  /** 1 = la portada. */
  orden: number;
  url: string;
  urlMiniatura: string;
}

/** Una prenda completa, para la pantalla de edición. */
export interface PrendaDetalle {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  categoria: { id: number; nombre: string };
  activa: boolean;
  creadoEn: string;
  actualizadoEn: string;
  variantes: Variante[];
  fotos: Foto[];
}

/** Los datos del formulario de la prenda (alta y edición). */
export interface DatosPrenda {
  nombre: string;
  descripcion: string | null;
  precio: number;
  categoriaId: number;
}

const URL = '/api/admin/prendas';

/** Todas las URLs de prendas, variantes y fotos (HU-002.4 a HU-002.9). */
@Service()
export class PrendasApi {
  private readonly http = inject(HttpClient);

  private readonly _cambios = signal(0);
  /**
   * Sube cada vez que termina un cambio en una prenda, sus variantes o sus fotos, bien o mal (si falló,
   * igual puede haberse guardado). El inicio del panel la mira: el stock se guarda al salir del campo, así
   * que el pedido puede seguir viajando cuando la dueña ya está en otra pantalla (CA-8 de la 006).
   */
  readonly cambios = this._cambios.asReadonly();

  /** Una página del listado. Solo viajan los filtros que tienen valor. */
  listar(filtros: FiltrosPrendas, pagina: number): Observable<Pagina<PrendaTarjeta>> {
    let params = new HttpParams().set('page', pagina);
    if (filtros.q.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.categoriaId !== null) params = params.set('categoriaId', filtros.categoriaId);
    if (filtros.activa !== null) params = params.set('activa', filtros.activa);
    return this.http.get<Pagina<PrendaTarjeta>>(URL, { params });
  }

  detalle(id: number): Observable<PrendaDetalle> {
    return this.http.get<PrendaDetalle>(`${URL}/${id}`);
  }

  crear(datos: DatosPrenda): Observable<PrendaDetalle> {
    return this.alTerminar(this.http.post<PrendaDetalle>(URL, datos));
  }

  editar(id: number, datos: DatosPrenda): Observable<PrendaDetalle> {
    return this.alTerminar(this.http.put<PrendaDetalle>(`${URL}/${id}`, datos));
  }

  /** 409 con lo que le falta si no se puede activar (CA-24). */
  cambiarActiva(id: number, activa: boolean): Observable<PrendaDetalle> {
    return this.alTerminar(this.http.put<PrendaDetalle>(`${URL}/${id}/activa`, { activa }));
  }

  /** Solo prendas inactivas; si está activa, 409 (CA-27). */
  borrar(id: number): Observable<void> {
    return this.alTerminar(this.http.delete<void>(`${URL}/${id}`));
  }

  // ---- Variantes ----

  agregarVariante(
    prendaId: number,
    talleId: number,
    colorId: number,
    stock: number,
  ): Observable<Variante> {
    return this.alTerminar(
      this.http.post<Variante>(`${URL}/${prendaId}/variantes`, { talleId, colorId, stock }),
    );
  }

  /** stockAnterior es el que se ve en pantalla: si ya no es el actual, 409 (no se pisa una venta). */
  cambiarStock(
    prendaId: number,
    varianteId: number,
    stock: number,
    stockAnterior: number,
  ): Observable<Variante> {
    return this.alTerminar(
      this.http.put<Variante>(
        `${URL}/${prendaId}/variantes/${varianteId}`,
        { stock, stockAnterior },
        { keepalive: true }, // llega aunque se cierre la página: también se guarda al salir
      ),
    );
  }

  quitarVariante(prendaId: number, varianteId: number): Observable<void> {
    return this.alTerminar(this.http.delete<void>(`${URL}/${prendaId}/variantes/${varianteId}`));
  }

  // ---- Fotos ----

  /** Sube la foto ya achicada, como multipart con el campo "archivo". */
  subirFoto(prendaId: number, foto: Blob): Observable<Foto> {
    const formulario = new FormData();
    formulario.append('archivo', foto, 'foto.jpg');
    return this.alTerminar(this.http.post<Foto>(`${URL}/${prendaId}/fotos`, formulario));
  }

  /** Manda todos los ids en el orden nuevo; la primera pasa a ser la portada (CA-20). */
  ordenarFotos(prendaId: number, ids: number[]): Observable<Foto[]> {
    return this.alTerminar(this.http.put<Foto[]>(`${URL}/${prendaId}/fotos/orden`, { ids }));
  }

  borrarFoto(prendaId: number, fotoId: number): Observable<void> {
    return this.alTerminar(this.http.delete<void>(`${URL}/${prendaId}/fotos/${fotoId}`));
  }

  private alTerminar<T>(pedido: Observable<T>): Observable<T> {
    const termino = () => this._cambios.update((n) => n + 1);
    return pedido.pipe(tap({ next: termino, error: termino }));
  }
}

// Se movió a shared/ para que también lo use el catálogo público (003); se reexporta para el panel.
export { formatearPrecio } from '../../../shared/precio';

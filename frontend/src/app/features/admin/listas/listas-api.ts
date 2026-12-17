import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** Una categoría, con cuántas prendas la usan (CA-1). */
export interface Categoria {
  id: number;
  nombre: string;
  cantidadPrendas: number;
}

/** Un talle, con su lugar en la lista (CA-5) y en cuántas variantes está. */
export interface Talle {
  id: number;
  nombre: string;
  orden: number;
  cantidadVariantes: number;
}

/** Un color, con su muestra en #RRGGBB (CA-7). */
export interface Color {
  id: number;
  nombre: string;
  hex: string;
  cantidadVariantes: number;
}

const URL = '/api/admin';

/** Las listas que usa el catálogo: categorías, talles y colores (HU-002.1 a HU-002.3). */
@Service()
export class ListasApi {
  private readonly http = inject(HttpClient);

  // ---- Categorías ----

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${URL}/categorias`);
  }

  crearCategoria(nombre: string): Observable<Categoria> {
    return this.http.post<Categoria>(`${URL}/categorias`, { nombre });
  }

  renombrarCategoria(id: number, nombre: string): Observable<Categoria> {
    return this.http.put<Categoria>(`${URL}/categorias/${id}`, { nombre });
  }

  borrarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/categorias/${id}`);
  }

  // ---- Talles ----

  talles(): Observable<Talle[]> {
    return this.http.get<Talle[]>(`${URL}/talles`);
  }

  crearTalle(nombre: string): Observable<Talle> {
    return this.http.post<Talle>(`${URL}/talles`, { nombre });
  }

  renombrarTalle(id: number, nombre: string): Observable<Talle> {
    return this.http.put<Talle>(`${URL}/talles/${id}`, { nombre });
  }

  borrarTalle(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/talles/${id}`);
  }

  /** Manda TODOS los ids en el orden nuevo; el backend devuelve la lista ya ordenada (CA-6). */
  ordenarTalles(ids: number[]): Observable<Talle[]> {
    return this.http.put<Talle[]>(`${URL}/talles/orden`, { ids });
  }

  // ---- Colores ----

  colores(): Observable<Color[]> {
    return this.http.get<Color[]>(`${URL}/colores`);
  }

  crearColor(nombre: string, hex: string): Observable<Color> {
    return this.http.post<Color>(`${URL}/colores`, { nombre, hex });
  }

  editarColor(id: number, nombre: string, hex: string): Observable<Color> {
    return this.http.put<Color>(`${URL}/colores/${id}`, { nombre, hex });
  }

  borrarColor(id: number): Observable<void> {
    return this.http.delete<void>(`${URL}/colores/${id}`);
  }
}

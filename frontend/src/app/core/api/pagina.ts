/** Una página de resultados, tal como la arma el backend (PaginaResponse). */
export interface Pagina<T> {
  contenido: T[];
  /** Empieza en 0. */
  pagina: number;
  tamanio: number;
  totalElementos: number;
  /** true si no hay más páginas después de esta: se esconde "Ver más". */
  ultima: boolean;
}

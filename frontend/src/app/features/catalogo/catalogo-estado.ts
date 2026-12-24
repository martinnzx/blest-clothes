import { Service } from '@angular/core';

import { FiltrosDisponibles, InicioCatalogo, TarjetaCatalogo } from './catalogo-api';

/**
 * Lo que una tarjeta deja anotado en el historial al abrir su prenda (el `state` del routerLink). El detalle lo lee
 * para saber si atrás está la pantalla de donde vino (CA-27 del rediseño visual) o si se entró directo por un link.
 *
 * Va en el historial y no en una variable porque así es de cada entrada: sigue siendo cierto al recargar, o si se va
 * y se vuelve con los botones del navegador.
 */
export const DESDE_UNA_TARJETA = { desdeUnaTarjeta: true } as const;

/** Lo que la grilla ya tenía cargado para unos filtros. */
export interface GrillaGuardada {
  /** La clave de los filtros (filtros-url.ts): si es otra, lo guardado no sirve. */
  clave: string;
  tarjetas: TarjetaCatalogo[];
  /** La última página cargada con "Ver más". */
  pagina: number;
  ultima: boolean;
  /** Cuántas prendas hay con esos filtros, contando las que faltan cargar. */
  total: number;
}

/**
 * La memoria del catálogo mientras la clienta navega (CA-15).
 *
 * Angular destruye la grilla al entrar al detalle y la crea de nuevo al volver. Sin esta memoria,
 * al volver se perderían las prendas sumadas con "Ver más" y la grilla arrancaría de cero (y el
 * scroll volvería arriba). Como el servicio es uno solo para toda la app, sobrevive al cambio de
 * pantalla: la grilla guarda acá lo que tiene y, si al volver los filtros son los mismos, lo usa
 * sin pedirle nada al backend. Con eso, withInMemoryScrolling (app.config.ts) puede devolver el
 * scroll al mismo lugar, porque las tarjetas ya están ahí.
 *
 * Es memoria de la pestaña: recargar la página la borra, y está bien (los datos pueden haber cambiado).
 */
@Service()
export class CatalogoEstado {
  private guardada: GrillaGuardada | null = null;
  private disponibles: FiltrosDisponibles | null = null;
  private datosDelInicio: InicioCatalogo | null = null;
  /** Hasta dónde se deslizó la fila de recién llegadas del inicio, en px. */
  recienLlegadasEn = 0;

  /** Lo guardado para esos filtros, o null si no hay o es de otros filtros. */
  grilla(clave: string): GrillaGuardada | null {
    return this.guardada?.clave === clave ? this.guardada : null;
  }

  guardarGrilla(grilla: GrillaGuardada): void {
    this.guardada = grilla;
  }

  /** Lo último que mostró el inicio: al volver se ve en el acto, mientras se actualiza (CA-27 del rediseño). */
  inicio(): InicioCatalogo | null {
    return this.datosDelInicio;
  }

  guardarInicio(datos: InicioCatalogo): void {
    this.datosDelInicio = datos;
  }

  /** Las opciones de filtro ya pedidas: cambian poco, no hace falta pedirlas cada vez. */
  filtrosDisponibles(): FiltrosDisponibles | null {
    return this.disponibles;
  }

  guardarFiltrosDisponibles(disponibles: FiltrosDisponibles): void {
    this.disponibles = disponibles;
  }
}

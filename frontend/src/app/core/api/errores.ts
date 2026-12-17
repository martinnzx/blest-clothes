import { HttpErrorResponse } from '@angular/common/http';

/** El mensaje para cuando no hay respuesta útil del backend (sin conexión, error 500...). */
export const SIN_CONEXION = 'No pudimos conectarnos. Probá de nuevo en un momento.';

/**
 * El mensaje para mostrarle a la dueña cuando un pedido falla.
 *
 * El backend responde los errores como ProblemDetail: {"status": 409, "detail": "Ya existe una categoría..."}.
 * Los 4xx traen en "detail" un mensaje pensado para mostrarse tal cual (RN-8). Los 5xx o la falta de
 * conexión no: ahí va un mensaje genérico.
 */
export function mensajeDeError(error: unknown, porDefecto = SIN_CONEXION): string {
  if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
    const detalle = error.error?.detail;
    if (typeof detalle === 'string' && detalle.length > 0) {
      return detalle;
    }
  }
  return porDefecto;
}

/**
 * Los errores por campo de un 400 de validación: {"errores": {"nombre": "El nombre es obligatorio"}}.
 * Devuelve {} si el error no es de ese tipo.
 */
export function erroresPorCampo(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse && error.status === 400) {
    const errores = error.error?.errores;
    if (errores && typeof errores === 'object') {
      return errores as Record<string, string>;
    }
  }
  return {};
}

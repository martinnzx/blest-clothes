import { HttpErrorResponse } from '@angular/common/http';

import { SIN_CONEXION, erroresPorCampo, mensajeDeError } from './errores';

describe('errores del backend', () => {
  const error = (status: number, cuerpo: unknown) =>
    new HttpErrorResponse({ status, error: cuerpo });

  it('un 409 muestra el mensaje del backend tal cual', () => {
    expect(mensajeDeError(error(409, { detail: 'Ya existe una categoría con ese nombre' }))).toBe(
      'Ya existe una categoría con ese nombre',
    );
  });

  it('un 500 o la falta de conexión muestran el mensaje genérico', () => {
    expect(mensajeDeError(error(500, { detail: 'NullPointerException en la línea 42' }))).toBe(
      SIN_CONEXION,
    );
    expect(mensajeDeError(error(0, null))).toBe(SIN_CONEXION);
    expect(mensajeDeError(new Error('otra cosa'), 'Algo falló')).toBe('Algo falló');
  });

  it('un 400 de validación trae los errores de cada campo', () => {
    const e = error(400, {
      detail: 'Hay datos inválidos en el formulario.',
      errores: { precio: 'Mal' },
    });

    expect(erroresPorCampo(e)).toEqual({ precio: 'Mal' });
    expect(erroresPorCampo(error(409, { detail: 'x' }))).toEqual({});
  });
});

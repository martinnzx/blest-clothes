import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { Auth } from './auth';

/**
 * Se mete en el medio de TODOS los pedidos HTTP de la app.
 *
 * A la ida: si el pedido va al panel (/api/admin/...), le pega la pulsera en el header Authorization.
 * A la vuelta: si el panel contesta 401 (pulsera vencida o inválida), cierra la sesión y manda
 * al login con "Tu sesión expiró" (CA-5).
 *
 * El login (/api/auth/login) no se toca: ahí un 401 significa "contraseña incorrecta" (CA-2), no "sesión vencida".
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const esDelPanel = req.url.startsWith('/api/admin');
  const token = auth.token();

  // Los pedidos son inmutables: para agregar un header se hace una copia con clone().
  const pedido =
    esDelPanel && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(pedido).pipe(
    catchError((error: unknown) => {
      if (esDelPanel && error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout(true);
      }
      return throwError(() => error); // el error sigue su camino: quien hizo el pedido también se entera
    }),
  );
};

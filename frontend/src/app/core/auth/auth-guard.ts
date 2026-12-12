import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Auth } from './auth';

/**
 * Decide si se puede entrar a una pantalla del panel (CA-7).
 * - Con sesión vigente: pasa.
 * - Sin sesión: va al login.
 * - Con una pulsera vieja ya vencida: va al login avisando "Tu sesión expiró" (CA-5).
 *
 * Ojo: esto es comodidad visual. La seguridad real la pone el backend con el 401 (CA-8),
 * porque el código del frontend lo puede modificar cualquiera desde su navegador.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.estaLogueada()) {
    return true;
  }
  // Devolver un UrlTree (en vez de navegar a mano) le dice al router "no entres acá, andá allá".
  const vencio = auth.token() !== null;
  return router.createUrlTree(['/admin/login'], vencio ? { queryParams: { expirada: 1 } } : {});
};

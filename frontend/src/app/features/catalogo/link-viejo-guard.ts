import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

/** Los parámetros que el catálogo entiende (filtros-url.ts). */
const FILTROS = ['q', 'categoriaId', 'talleId', 'colorId', 'orden'];

/**
 * Antes del rediseño, el catálogo estaba en "/". Un link viejo con filtros ("/?categoriaId=3") va a "/prendas" con
 * todos sus parámetros (CA-20). Los demás abren el inicio, también con lo que suman Instagram o Facebook, como
 * "fbclid" (CA-21).
 *
 * replaceUrl: el link viejo no queda en el historial. Si quedara, el Atrás volvería a él y redirigiría otra vez.
 */
export const linkViejoGuard: CanActivateFn = (ruta) => {
  if (!FILTROS.some((filtro) => ruta.queryParamMap.has(filtro))) return true;
  const catalogo = inject(Router).createUrlTree(['/prendas'], { queryParams: ruta.queryParams });
  return new RedirectCommand(catalogo, { replaceUrl: true });
};

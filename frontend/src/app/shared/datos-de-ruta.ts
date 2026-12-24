import { Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

/**
 * El `data` de la pantalla que se está viendo (app.routes.ts), para que un marco se adapte a ella: su encabezado,
 * por ejemplo. Se llama en el constructor o en un campo del marco.
 */
export function datosDeLaPantalla<T extends object>(): Signal<T> {
  const marco = inject(ActivatedRoute);
  return toSignal(
    inject(Router).events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      startWith(null),
      map(() => ultimaHija(marco.snapshot).data as T),
    ),
    { requireSync: true },
  );
}

function ultimaHija(ruta: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  return ruta.firstChild ? ultimaHija(ruta.firstChild) : ruta;
}

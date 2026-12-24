import { ViewportScroller } from '@angular/common';
import { Service, inject } from '@angular/core';
import { CanActivateFn, NavigationSkipped, Router, Scroll } from '@angular/router';
import { filter, take } from 'rxjs';

/** Una hoja que se puede cerrar desde afuera. */
interface Cerrable {
  estaAbierta(): boolean;
  cerrar(): void;
}

/** La última hoja que se abrió. La anota cada Hoja: hay una sola a la vista por vez. */
@Service()
export class HojaALaVista {
  private hoja: Cerrable | null = null;

  anotar(hoja: Cerrable): void {
    this.hoja = hoja;
  }

  olvidar(hoja: Cerrable): void {
    if (this.hoja === hoja) this.hoja = null;
  }

  /** Devuelve si había una para cerrar. */
  cerrar(): boolean {
    if (!this.hoja?.estaAbierta()) return false;
    this.hoja.cerrar();
    return true;
  }
}

/**
 * Con una hoja abierta, el Atrás del celular cierra solo la hoja y la pantalla queda igual. Para el navegador la
 * hoja no es una pantalla: sin esto, el gesto del iPhone la cerraba y además volvía a la anterior.
 *
 * Es un guard que frena ese cambio de pantalla. Necesita canceledNavigationResolution: 'computed' (app.config.ts),
 * que después de frenarlo deja el historial como estaba. Las rutas donde el Atrás puede cambiar solo los filtros
 * llevan runGuardsAndResolvers: 'always', porque si no Angular no llama al guard.
 */
export const atrasCierraHoja: CanActivateFn = () => {
  const router = inject(Router);
  if (router.currentNavigation()?.trigger !== 'popstate') return true;
  if (!inject(HojaALaVista).cerrar()) return true;

  // Al reponer el historial, Angular cree que se tocó un link a esta misma pantalla y sube hasta arriba
  const scroll = inject(ViewportScroller);
  const lugar = scroll.getScrollPosition();
  router.events
    .pipe(
      filter((evento) => evento instanceof Scroll),
      take(1),
      filter((evento) => evento.routerEvent instanceof NavigationSkipped),
    )
    .subscribe(() => queueMicrotask(() => scroll.scrollToPosition(lugar, { behavior: 'instant' })));
  return false;
};

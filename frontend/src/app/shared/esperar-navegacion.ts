import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { MonoTypeOperatorFunction, filter, map, of, switchMap, take } from 'rxjs';

/**
 * Si se está yendo a otra pantalla, espera a que termine antes de dejar pasar el valor.
 *
 * Es para lo que se escribe en un buscador, que va a la URL un rato después: si en ese rato se tocó una prenda y su
 * código todavía se está descargando, cambiar la URL cancelaría ese viaje. Si la otra pantalla se abre, la del
 * buscador se destruye y el valor se pierde, que es lo correcto; por eso va antes de takeUntilDestroyed().
 */
export function esperarNavegacion<T>(): MonoTypeOperatorFunction<T> {
  const { currentNavigation } = inject(Router);
  const navegacion = toObservable(currentNavigation);
  return switchMap((valor) =>
    currentNavigation() === null
      ? of(valor)
      : navegacion.pipe(
          filter(() => currentNavigation() === null), // lo guardado puede ser de un instante antes
          take(1),
          map(() => valor),
        ),
  );
}

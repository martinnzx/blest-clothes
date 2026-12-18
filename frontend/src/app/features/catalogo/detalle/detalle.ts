import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';

import { formatearPrecio } from '../../../shared/precio';
import { Boton } from '../../../shared/ui/boton';
import { CatalogoApi, PrendaCatalogo } from '../catalogo-api';

type Estado = 'cargando' | 'listo' | 'no-disponible' | 'error';

/**
 * El detalle de una prenda (HU-003.4): las fotos en grande, el nombre, el precio y la descripción.
 * Su URL (/prendas/:id) se puede compartir (CA-23). Si la prenda ya no está, lo dice con palabras y
 * ofrece volver al catálogo, nunca un error técnico (CA-25).
 *
 * Las fotos se deslizan con el dedo gracias a CSS scroll-snap: una fila horizontal con scroll en la
 * que cada foto "encaja" en su lugar al soltar. Los puntitos muestran cuál se está viendo.
 */
@Component({
  selector: 'app-detalle',
  imports: [Boton, RouterLink],
  templateUrl: './detalle.html',
})
export class Detalle {
  private readonly api = inject(CatalogoApi);
  private readonly titulo = inject(Title);
  private readonly route = inject(ActivatedRoute);

  protected readonly prenda = signal<PrendaCatalogo | null>(null);
  protected readonly estado = signal<Estado>('cargando');
  /** La foto que se está viendo (0 = la portada). */
  protected readonly fotoActual = signal(0);
  private readonly recargas = signal(0);
  protected readonly formatearPrecio = formatearPrecio;

  constructor() {
    // El id de la URL, y otra vez el mismo cada vez que se toca "Reintentar"
    combineLatest([this.route.paramMap, toObservable(this.recargas)])
      .pipe(
        map(([params]) => Number(params.get('id'))),
        tap(() => {
          this.estado.set('cargando');
          this.fotoActual.set(0);
        }),
        switchMap((id) =>
          this.api.detalle(id).pipe(
            map((prenda): PrendaCatalogo | Estado => prenda),
            catchError((error: unknown) =>
              of<Estado>(
                error instanceof HttpErrorResponse && error.status === 404
                  ? 'no-disponible'
                  : 'error',
              ),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => {
        if (typeof resultado === 'string') {
          this.estado.set(resultado);
          return;
        }
        this.prenda.set(resultado);
        this.titulo.setTitle(`${resultado.nombre} · Blest Clothes`);
        this.estado.set('listo');
      });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  /** Al deslizar: qué foto quedó a la vista (cada una ocupa todo el ancho de la fila). */
  protected alDeslizar(evento: Event): void {
    const fila = evento.target as HTMLElement;
    if (fila.clientWidth > 0) {
      this.fotoActual.set(Math.round(fila.scrollLeft / fila.clientWidth));
    }
  }
}

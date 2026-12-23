import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, catchError, filter, fromEvent, merge, of, skip, switchMap, tap } from 'rxjs';

import { fechaEnPalabras, hoyEnArgentina } from '../../../shared/fecha';
import { formatearPrecio } from '../../../shared/precio';
import { Boton } from '../../../shared/ui/boton';
import { Fallo } from '../../../shared/ui/fallo';
import { Icono } from '../../../shared/ui/icono';
import { Miniatura } from '../../../shared/ui/miniatura';
import { Titulo } from '../../../shared/ui/titulo';
import { PrendasApi } from '../prendas/prendas-api';
import { VentasApi } from '../ventas/ventas-api';
import { Alertas } from './alertas/alertas';
import { Dashboard, DashboardApi } from './dashboard-api';

/**
 * El inicio del panel (HU-006.1 a HU-006.5, HU-8 del rediseño visual): arranca por lo vendido hoy.
 * Muestra el estado del negocio en un solo pedido y se actualiza al entrar, al volver de otra app (visibilitychange), al terminar una venta o un cambio de
 * prenda que estaba en vuelo y con "Reintentar", conservando los últimos datos buenos mientras refresca.
 */
@Component({
  selector: 'app-panel',
  imports: [RouterLink, Alertas, Boton, Fallo, Icono, Miniatura, Titulo],
  templateUrl: './panel.html',
})
export class Panel {
  private readonly api = inject(DashboardApi);
  private readonly ventasApi = inject(VentasApi);
  private readonly prendasApi = inject(PrendasApi);
  private readonly documento = inject(DOCUMENT);
  private readonly recargas = new Subject<void>();

  protected readonly formatearPrecio = formatearPrecio;
  protected readonly datos = signal<Dashboard | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  /** El día de los datos que se ven: si no se pudieron actualizar, no dice que los de ayer son de hoy. */
  protected readonly fecha = signal(fechaEnPalabras(hoyEnArgentina()));

  constructor() {
    const alVolverVisible$ = fromEvent(this.documento, 'visibilitychange').pipe(
      filter(() => this.documento.visibilityState === 'visible'),
    );
    const porCambiosDeVentas$ = toObservable(this.ventasApi.cambios).pipe(skip(1));
    const porCambiosDePrendas$ = toObservable(this.prendasApi.cambios).pipe(skip(1));

    // Todo entra en un solo switchMap: un pedido nuevo cancela el anterior y el catchError adentro
    // evita que un fallo corte las recargas futuras. Si responde 401, el interceptor manda al login.
    merge(of(undefined), this.recargas, alVolverVisible$, porCambiosDeVentas$, porCambiosDePrendas$)
      .pipe(
        tap(() => {
          this.cargando.set(true);
          // Con datos en pantalla el aviso sigue hasta que lleguen los nuevos: todavía son viejos (CA-23)
          if (this.datos() === null) this.error.set(false);
        }),
        switchMap(() => this.api.obtener().pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => {
        this.cargando.set(false);
        if (resultado === null) {
          this.error.set(true);
          return;
        }
        this.fecha.set(fechaEnPalabras(hoyEnArgentina()));
        this.datos.set(resultado);
        this.error.set(false);
      });
  }

  protected reintentar(): void {
    this.recargas.next();
  }

  protected etiquetaVentas(cantidad: number): string {
    return cantidad === 1 ? '1 venta' : `${cantidad} ventas`;
  }

  protected etiquetaUnidades(cantidad: number): string {
    return cantidad === 1 ? '1 unidad' : `${cantidad} unidades`;
  }
}

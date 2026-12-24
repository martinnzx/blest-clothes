import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, forkJoin, map, of, switchMap, tap } from 'rxjs';

import { Pagina } from '../../../../core/api/pagina';
import { formatearPrecio } from '../../../../shared/precio';
import { Boton } from '../../../../shared/ui/boton';
import { Fallo } from '../../../../shared/ui/fallo';
import { FilaDePestanas } from '../../../../shared/ui/fila-de-pestanas';
import { Icono } from '../../../../shared/ui/icono';
import { Pestana } from '../../../../shared/ui/pestana';
import { Titulo } from '../../../../shared/ui/titulo';
import { DESDE_LA_LISTA } from '../../layout/volver-a-lista';
import { agruparPorDia } from '../agrupar-por-dia';
import { PeriodoVentas, ResumenVentas, VentaTarjeta, VentasApi } from '../ventas-api';

interface OpcionPeriodo {
  valor: PeriodoVentas;
  etiqueta: string;
}

const PERIODOS: OpcionPeriodo[] = [
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: 'semana', etiqueta: 'Esta semana' },
  { valor: 'mes', etiqueta: 'Este mes' },
  { valor: 'todas', etiqueta: 'Todas' },
];

const PERIODOS_VALIDOS = new Set<string>(PERIODOS.map((p) => p.valor));

function periodoDe(valor: string | null): PeriodoVentas {
  return valor !== null && PERIODOS_VALIDOS.has(valor) ? (valor as PeriodoVentas) : 'hoy';
}

/**
 * Listado de ventas del panel (HU-005.4): pestañas de período (en la URL), total del período, ventas
 * agrupadas por día (CA-48 del rediseño visual) y "Ver más".
 */
@Component({
  selector: 'app-lista-ventas',
  imports: [RouterLink, Boton, Fallo, FilaDePestanas, Icono, Pestana, Titulo],
  templateUrl: './lista.html',
})
export class Lista {
  private readonly api = inject(VentasApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly formatearPrecio = formatearPrecio;
  protected readonly periodos = PERIODOS;
  protected readonly desdeLaLista = DESDE_LA_LISTA;

  protected readonly periodo = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => periodoDe(params.get('periodo'))),
      distinctUntilChanged(),
    ),
    { requireSync: true },
  );
  private readonly recargas = signal(0);

  private readonly consulta = computed(() => ({
    periodo: this.periodo(),
    recarga: this.recargas(),
    cambios: this.api.cambios(), // si termina un registro o una anulación con la lista abierta, se recarga
  }));

  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly tarjetas = signal<VentaTarjeta[]>([]);
  protected readonly resumen = signal<ResumenVentas>({ cantidad: 0, total: 0 });
  private readonly pagina = signal(0);
  protected readonly ultima = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);

  protected readonly dias = computed(() => agruparPorDia(this.tarjetas()));

  constructor() {
    toObservable(this.consulta)
      .pipe(
        tap(() => {
          this.estado.set('cargando');
          this.errorMas.set(false);
          this.cargandoMas.set(false);
        }),
        switchMap(({ periodo }) =>
          forkJoin({
            pagina: this.api.listar(periodo, 0),
            resumen: this.api.resumen(periodo),
          }).pipe(
            map(
              (resultado): { pagina: Pagina<VentaTarjeta>; resumen: ResumenVentas } | null =>
                resultado,
            ),
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => {
        if (resultado === null) {
          this.estado.set('error');
          return;
        }
        this.tarjetas.set(resultado.pagina.contenido);
        this.resumen.set(resultado.resumen);
        this.pagina.set(resultado.pagina.pagina);
        this.ultima.set(resultado.pagina.ultima);
        this.estado.set('listo');
      });
  }

  protected elegirPeriodo(valor: PeriodoVentas): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { periodo: valor },
      replaceUrl: true,
    });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  protected verMas(): void {
    // Cada carga tiene su propia consulta: si cambió, esta página es de una lista que ya no se muestra
    const consulta = this.consulta();
    this.cargandoMas.set(true);
    this.errorMas.set(false);

    this.api.listar(consulta.periodo, this.pagina() + 1).subscribe({
      next: (pagina) => {
        if (consulta !== this.consulta()) return;
        this.cargandoMas.set(false);
        this.tarjetas.update((anteriores) => [...anteriores, ...pagina.contenido]);
        this.pagina.set(pagina.pagina);
        this.ultima.set(pagina.ultima);
      },
      error: () => {
        if (consulta !== this.consulta()) return;
        this.cargandoMas.set(false);
        this.errorMas.set(true);
      },
    });
  }
}

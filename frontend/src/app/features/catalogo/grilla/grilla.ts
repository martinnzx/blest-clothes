import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';

import { Pagina } from '../../../core/api/pagina';
import { Boton } from '../../../shared/ui/boton';
import { CatalogoApi, FiltrosCatalogo, TarjetaCatalogo } from '../catalogo-api';
import { SIN_FILTROS } from '../filtros-url';
import { Tarjeta } from './tarjeta';

/**
 * La grilla del catálogo (HU-003.1): 2 columnas en el celular (excepción de la constitution §7,
 * MEMORY.md 2026-12-18), de a 12 prendas con "Ver más".
 *
 * Cómo viajan los cambios: filtros ──switchMap──▶ GET /api/public/prendas?...&page=0.
 * switchMap descarta la respuesta vieja si los filtros cambian mientras viaja.
 */
@Component({
  selector: 'app-grilla',
  imports: [Boton, Tarjeta],
  templateUrl: './grilla.html',
})
export class Grilla {
  private readonly api = inject(CatalogoApi);

  /** Lo que eligió la clienta. */
  protected readonly filtros = signal<FiltrosCatalogo>(SIN_FILTROS);
  /** Se incrementa con "Reintentar" para volver a pedir con los mismos filtros. */
  private readonly recargas = signal(0);
  /** Un objeto nuevo en cada recarga: si fuera el mismo filtros(), el computed no avisaría el cambio. */
  private readonly pedido = computed(() => ({ filtros: this.filtros(), vez: this.recargas() }));

  protected readonly tarjetas = signal<TarjetaCatalogo[]>([]);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  private readonly pagina = signal(0);
  protected readonly ultima = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);

  /** Las tarjetas grises mientras carga (CA-27): tantas como entran en una página. */
  protected readonly esqueletos = Array.from({ length: 6 }, (_, i) => i);

  constructor() {
    toObservable(this.pedido)
      .pipe(
        tap(() => this.estado.set('cargando')),
        switchMap(({ filtros }) => this.api.listar(filtros, 0).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((pagina) => {
        if (pagina === null) {
          this.estado.set('error');
          return;
        }
        this.tarjetas.set(pagina.contenido);
        this.mostrarPagina(pagina);
        this.estado.set('listo');
      });
  }

  /** Trae las 12 siguientes y las suma abajo, sin perder las que ya se ven (CA-3). */
  protected verMas(): void {
    const filtros = this.filtros();
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    this.api.listar(filtros, this.pagina() + 1).subscribe({
      next: (pagina) => {
        this.cargandoMas.set(false);
        if (filtros !== this.filtros()) return; // mientras tanto cambiaron los filtros
        this.tarjetas.update((anteriores) => [...anteriores, ...pagina.contenido]);
        this.mostrarPagina(pagina);
      },
      error: () => {
        this.cargandoMas.set(false);
        this.errorMas.set(true);
      },
    });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  private mostrarPagina(pagina: Pagina<TarjetaCatalogo>): void {
    this.pagina.set(pagina.pagina);
    this.ultima.set(pagina.ultima);
  }
}

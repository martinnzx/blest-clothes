import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';

import { Boton } from '../../../../shared/ui/boton';
import { Chip } from '../../../../shared/ui/chip';
import { Entrada } from '../../../../shared/ui/entrada';
import { Pagina } from '../../../../core/api/pagina';
import { Categoria, ListasApi } from '../../listas/listas-api';
import { FiltrosPrendas, PrendaTarjeta, PrendasApi, formatearPrecio } from '../prendas-api';

/**
 * El listado de prendas del panel (HU-002.9): tarjetas, buscador, filtros y "Ver más".
 *
 * Cómo viajan los cambios:
 *   texto (cada tecla) ──debounce 300 ms──▶ busqueda ─┐
 *   categoriaId ──────────────────────────────────────┼─▶ filtros ──switchMap──▶ GET /prendas?...&page=0
 *   activa ───────────────────────────────────────────┘
 * - debounceTime: espera a que la dueña deje de escribir 300 ms antes de buscar (CA-29), así no sale un
 *   pedido por cada letra.
 * - switchMap: si llega un filtro nuevo mientras el pedido anterior viaja, descarta la respuesta vieja.
 *   Sin esto, una respuesta lenta de "cam" podría pisar la de "camperon".
 */
@Component({
  selector: 'app-lista-prendas',
  imports: [RouterLink, Boton, Chip, Entrada],
  templateUrl: './lista.html',
})
export class Lista {
  private readonly api = inject(PrendasApi);
  protected readonly formatearPrecio = formatearPrecio;

  // ---- Filtros ----
  /** Lo que está escrito en el buscador, letra por letra. */
  protected readonly texto = signal('');
  /** El texto ya "asentado": cambia 300 ms después de la última tecla. */
  private readonly busqueda = toSignal(
    toObservable(this.texto).pipe(
      debounceTime(300),
      map((t) => t.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly activa = signal<boolean | null>(null);
  /** Se incrementa con "Reintentar" para volver a pedir con los mismos filtros. */
  private readonly recargas = signal(0);

  private readonly filtros = computed<FiltrosPrendas>(() => {
    this.recargas(); // solo para que "Reintentar" genere un pedido nuevo
    return { q: this.busqueda(), categoriaId: this.categoriaId(), activa: this.activa() };
  });
  protected readonly hayFiltros = computed(() => {
    const f = this.filtros();
    return f.q !== '' || f.categoriaId !== null || f.activa !== null;
  });

  // ---- Resultados ----
  protected readonly tarjetas = signal<PrendaTarjeta[]>([]);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly total = signal(0);
  private readonly pagina = signal(0);
  protected readonly ultima = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);

  /** Para el filtro por categoría. Si no cargan, el filtro no se muestra. */
  protected readonly categorias = signal<Categoria[]>([]);

  constructor() {
    inject(ListasApi)
      .categorias()
      .subscribe({
        next: (lista) => this.categorias.set(lista),
        error: () => this.categorias.set([]),
      });

    toObservable(this.filtros)
      .pipe(
        tap(() => this.estado.set('cargando')),
        switchMap((filtros) =>
          this.api.listar(filtros, 0).pipe(
            map((pagina): Pagina<PrendaTarjeta> | null => pagina),
            catchError(() => of(null)), // el error no corta la cadena: el próximo filtro vuelve a buscar
          ),
        ),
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

  /** Trae la página siguiente y la suma abajo (CA-31). */
  protected verMas(): void {
    const filtros = this.filtros();
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    this.api.listar(filtros, this.pagina() + 1).subscribe({
      next: (pagina) => {
        this.cargandoMas.set(false);
        if (filtros !== this.filtros()) return; // mientras tanto cambiaron los filtros: esta página ya no va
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

  protected elegirCategoria(evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    this.categoriaId.set(valor === '' ? null : Number(valor));
  }

  /** Los chips de estado: null es "Todas". */
  protected filtrarActiva(valor: boolean | null): void {
    this.activa.set(valor);
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  private mostrarPagina(pagina: Pagina<PrendaTarjeta>): void {
    this.pagina.set(pagina.pagina);
    this.ultima.set(pagina.ultima);
    this.total.set(pagina.totalElementos);
  }
}

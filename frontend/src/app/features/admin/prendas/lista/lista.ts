import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  skip,
  switchMap,
  tap,
} from 'rxjs';

import { Pagina } from '../../../../core/api/pagina';
import { esperarNavegacion } from '../../../../shared/esperar-navegacion';
import { idDeUrl } from '../../../../shared/id-de-url';
import { Boton } from '../../../../shared/ui/boton';
import { Chip } from '../../../../shared/ui/chip';
import { Fallo } from '../../../../shared/ui/fallo';
import { FilaDePestanas } from '../../../../shared/ui/fila-de-pestanas';
import { Icono } from '../../../../shared/ui/icono';
import { Miniatura } from '../../../../shared/ui/miniatura';
import { Pestana } from '../../../../shared/ui/pestana';
import { Titulo } from '../../../../shared/ui/titulo';
import { DESDE_LA_LISTA } from '../../layout/volver-a-lista';
import { Categoria, ListasApi } from '../../listas/listas-api';
import { FiltrosPrendas, PrendaTarjeta, PrendasApi, formatearPrecio } from '../prendas-api';

/** Los chips de estado, con lo que va en la URL (?estado=inactivas). */
const ESTADOS: { valor: boolean | null; nombre: string; url: string | null }[] = [
  { valor: null, nombre: 'Todas', url: null },
  { valor: true, nombre: 'Activas', url: 'activas' },
  { valor: false, nombre: 'Inactivas', url: 'inactivas' },
];

/** Lo que no se entiende se ignora: un id que no es número muestra todas las categorías. */
function desdeUrl(params: ParamMap): FiltrosPrendas {
  return {
    q: params.get('q')?.trim() ?? '',
    categoriaId: idDeUrl(params.get('categoriaId')),
    activa: ESTADOS.find((e) => e.url === params.get('estado'))?.valor ?? null,
  };
}

function mismos(a: FiltrosPrendas, b: FiltrosPrendas): boolean {
  return a.q === b.q && a.categoriaId === b.categoriaId && a.activa === b.activa;
}

/**
 * El listado de prendas del panel (HU-002.9): buscador, categorías, estado y "Ver más".
 *
 * Como en el catálogo, los filtros viven en la URL: recargar o volver de una prenda los conserva (CA-57 del
 * rediseño visual), y tocar "Prendas" en la barra los limpia.
 *
 *   toque ──router.navigate──▶ URL ──▶ filtros ──switchMap──▶ GET /prendas?...&page=0
 *   texto (cada tecla) ──debounce 300 ms──▶ URL
 *
 * - debounceTime: espera a que la dueña deje de escribir antes de buscar (CA-29), así no sale un pedido por letra.
 * - switchMap: si llega un filtro nuevo mientras el pedido anterior viaja, descarta la respuesta vieja.
 *   Sin esto, una respuesta lenta de "cam" podría pisar la de "camperon".
 */
@Component({
  selector: 'app-lista-prendas',
  imports: [RouterLink, Boton, Chip, Fallo, FilaDePestanas, Icono, Miniatura, Pestana, Titulo],
  templateUrl: './lista.html',
})
export class Lista {
  private readonly api = inject(PrendasApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly formatearPrecio = formatearPrecio;
  protected readonly estados = ESTADOS;
  protected readonly desdeLaLista = DESDE_LA_LISTA;

  // ---- Filtros ----
  protected readonly filtros = toSignal(
    this.route.queryParamMap.pipe(map(desdeUrl), distinctUntilChanged(mismos)),
    { requireSync: true },
  );
  protected readonly hayFiltros = computed(() => {
    const f = this.filtros();
    return f.q !== '' || f.categoriaId !== null || f.activa !== null;
  });
  /** Lo que está escrito en el buscador, letra por letra. Va a la URL 300 ms después de la última tecla. */
  protected readonly texto = signal(this.filtros().q);
  /** La última búsqueda que esta pantalla mandó a la URL. No es una signal: solo distingue quién la cambió. */
  private busquedaEnviada = this.texto();

  /** Se incrementa con "Reintentar" para volver a pedir con los mismos filtros. */
  private readonly recargas = signal(0);
  /** Un objeto nuevo en cada carga: identifica de qué lista es una respuesta. */
  private readonly consulta = computed(() => ({
    filtros: this.filtros(),
    vez: this.recargas(),
    // El stock se guarda también al salir de la prenda: ese pedido puede terminar con la lista ya abierta
    cambios: this.api.cambios(),
  }));

  // ---- Resultados ----
  protected readonly tarjetas = signal<PrendaTarjeta[]>([]);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly total = signal(0);
  private readonly pagina = signal(0);
  protected readonly ultima = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);

  /** Las pestañas. Si no cargan, no se muestran, y la lista anda igual. */
  protected readonly categorias = signal<Categoria[]>([]);

  constructor() {
    inject(ListasApi)
      .categorias()
      .subscribe({
        next: (lista) => this.categorias.set(lista),
        error: () => this.categorias.set([]),
      });

    toObservable(this.consulta)
      .pipe(
        tap(() => {
          this.estado.set('cargando');
          // Lo de "Ver más" era de la lista anterior
          this.cargandoMas.set(false);
          this.errorMas.set(false);
        }),
        switchMap(({ filtros }) =>
          // El error no corta la cadena: el próximo filtro vuelve a buscar
          this.api.listar(filtros, 0).pipe(catchError(() => of(null))),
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

    toObservable(this.texto)
      .pipe(
        skip(1), // el valor inicial ya está en la URL
        debounceTime(300),
        map((t) => t.trim()),
        distinctUntilChanged(),
        esperarNavegacion(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => this.cambiar({ q }));

    // Si la búsqueda cambió desde afuera (se tocó "Prendas" en la barra), el buscador la sigue. Si la mandó esta
    // pantalla no se toca: la dueña puede haber seguido escribiendo.
    toObservable(this.filtros)
      .pipe(takeUntilDestroyed())
      .subscribe(({ q }) => {
        if (q === this.busquedaEnviada) return;
        this.busquedaEnviada = q;
        this.texto.set(q);
      });
  }

  /** Trae la página siguiente y la suma abajo (CA-31). */
  protected verMas(): void {
    const consulta = this.consulta();
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    this.api.listar(consulta.filtros, this.pagina() + 1).subscribe({
      next: (pagina) => {
        if (consulta !== this.consulta()) return; // mientras tanto cambiaron los filtros: esta página ya no va
        this.cargandoMas.set(false);
        this.tarjetas.update((anteriores) => [...anteriores, ...pagina.contenido]);
        this.mostrarPagina(pagina);
      },
      error: () => {
        if (consulta !== this.consulta()) return;
        this.cargandoMas.set(false);
        this.errorMas.set(true);
      },
    });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  /** Cambia la URL, y la lista se actualiza sola. replaceUrl: el Atrás sale de la lista, no deshace cada toque. */
  protected cambiar(cambios: Partial<FiltrosPrendas>): void {
    const { q, categoriaId, activa } = { ...this.filtros(), ...cambios };
    this.busquedaEnviada = q;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: q || null,
        categoriaId,
        estado: ESTADOS.find((e) => e.valor === activa)!.url,
      },
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  private mostrarPagina(pagina: Pagina<PrendaTarjeta>): void {
    this.pagina.set(pagina.pagina);
    this.ultima.set(pagina.ultima);
    this.total.set(pagina.totalElementos);
  }
}

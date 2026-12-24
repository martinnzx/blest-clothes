import { ViewportScroller } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  of,
  skip,
  switchMap,
  tap,
} from 'rxjs';

import { Pagina } from '../../../core/api/pagina';
import { esperarNavegacion } from '../../../shared/esperar-navegacion';
import { Boton } from '../../../shared/ui/boton';
import { Icono } from '../../../shared/ui/icono';
import { Pestana } from '../../../shared/ui/pestana';
import { Buscador } from '../buscador';
import {
  CatalogoApi,
  FiltrosCatalogo,
  FiltrosDisponibles,
  Orden,
  TarjetaCatalogo,
} from '../catalogo-api';
import { SIN_FILTROS, aUrl, cantidadDeFiltros, clave, desdeUrl, hayFiltros } from '../filtros-url';
import { OpcionesFiltro, alternar } from './opciones-filtro';
import { PanelFiltros } from './panel-filtros';
import { CatalogoEstado } from '../catalogo-estado';
import { Tarjeta } from './tarjeta';

/**
 * La grilla del catálogo (HU-003.1 a HU-003.3): 2 columnas en el celular (excepción de la
 * constitution §7, MEMORY.md 2026-12-18), de a 12 prendas con "Ver más".
 *
 * La URL es la fuente de verdad (CA-24): la pantalla LEE los filtros de los query params y, cuando
 * la clienta toca algo, no cambia un signal propio sino la URL. Así, lo que se ve es siempre lo que
 * dice la URL, y compartirla muestra lo mismo en otro celular.
 *
 *   toque ──router.navigate(queryParams, replaceUrl)──▶ URL ──queryParamMap──▶ filtros ──switchMap──▶ GET
 *
 * replaceUrl: cada toque de chip reemplaza la entrada del historial en vez de sumar una, así el
 * botón Atrás del celular sale del catálogo en vez de deshacer filtro por filtro.
 */
@Component({
  selector: 'app-grilla',
  imports: [Boton, Icono, OpcionesFiltro, PanelFiltros, Pestana, Tarjeta],
  templateUrl: './grilla.html',
})
export class Grilla {
  private readonly api = inject(CatalogoApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly memoria = inject(CatalogoEstado);
  private readonly buscador = inject(Buscador);
  private readonly ventana = inject(ViewportScroller);
  private readonly alSalir = inject(DestroyRef);

  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');
  private readonly pestanas = viewChild<ElementRef<HTMLElement>>('pestanas');

  /** Lo que dice la URL. Solo cambia si cambian los filtros (no por otros cambios de la URL). */
  protected readonly filtros = toSignal(
    this.route.queryParamMap.pipe(
      map(desdeUrl),
      distinctUntilChanged((a, b) => clave(a) === clave(b)),
    ),
    { initialValue: SIN_FILTROS },
  );
  protected readonly hayFiltros = computed(() => hayFiltros(this.filtros()));
  /** El número del botón "Filtrar (2)" (CA-19 del rediseño visual). */
  protected readonly cantidadDeFiltros = computed(() => cantidadDeFiltros(this.filtros()));
  /** El botón "Filtrar" aparece solo si hay talles o colores para elegir. */
  protected readonly hayPanel = computed(
    () => this.disponibles().talles.length > 0 || this.disponibles().colores.length > 0,
  );

  /** Lo que está escrito en el buscador, letra por letra. Va a la URL 300 ms después de la última tecla. */
  protected readonly texto = signal(desdeUrl(this.route.snapshot.queryParamMap).q);

  /** La última búsqueda que esta pantalla mandó a la URL. No es una signal: solo distingue quién la cambió. */
  private busquedaEnviada = this.texto();

  /** Las opciones de filtro. Si no cargan, los chips no se muestran y la grilla anda igual. */
  protected readonly disponibles = signal<FiltrosDisponibles>({
    categorias: [],
    talles: [],
    colores: [],
  });

  /** Se incrementa con "Reintentar" para volver a pedir con los mismos filtros. */
  private readonly recargas = signal(0);
  /** Un objeto nuevo en cada recarga: si fuera el mismo filtros(), el computed no avisaría el cambio. */
  private readonly pedido = computed(() => ({ filtros: this.filtros(), vez: this.recargas() }));

  protected readonly tarjetas = signal<TarjetaCatalogo[]>([]);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly sinResultados = computed(
    () => this.estado() === 'listo' && this.tarjetas().length === 0,
  );
  private readonly total = signal(0);
  /** "1 prenda", "13 prendas", o nada si todavía no se sabe. */
  protected readonly cuantas = computed(() => {
    if (this.estado() !== 'listo') return '';
    return this.total() === 1 ? '1 prenda' : `${this.total()} prendas`;
  });
  private readonly pagina = signal(0);
  protected readonly ultima = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);
  /** Cuenta las cargas desde la página 0. No es una signal: no se muestra, solo identifica la grilla actual. */
  private carga = 0;

  /** Las tarjetas grises mientras carga (CA-27). */
  protected readonly esqueletos = Array.from({ length: 6 }, (_, i) => i);

  /** Para la columna de la computadora: aplica cada toque sobre lo que dice la URL. */
  protected readonly alternar = alternar;

  protected readonly ordenes: { valor: Orden; nombre: string }[] = [
    { valor: 'nuevas', nombre: 'Más nuevas' },
    { valor: 'precio-asc', nombre: 'Menor precio' },
    { valor: 'precio-desc', nombre: 'Mayor precio' },
  ];

  constructor() {
    const yaPedidos = this.memoria.filtrosDisponibles();
    if (yaPedidos) {
      this.disponibles.set(yaPedidos);
    } else {
      this.api.filtros().subscribe({
        next: (disponibles) => {
          this.disponibles.set(disponibles);
          this.memoria.guardarFiltrosDisponibles(disponibles);
        },
        error: () => {}, // sin opciones de filtro la grilla igual se puede usar
      });
    }

    // Al volver del detalle con los mismos filtros: lo ya cargado se muestra en el acto, sin pedir
    // nada, así el scroll puede volver al mismo lugar (CA-15). Va acá y no en el pedido de abajo
    // para que las tarjetas estén antes del primer dibujo de la pantalla.
    const guardada = this.memoria.grilla(clave(this.filtros()));
    if (guardada) {
      this.tarjetas.set(guardada.tarjetas);
      this.pagina.set(guardada.pagina);
      this.ultima.set(guardada.ultima);
      this.total.set(guardada.total);
      this.estado.set('listo');
    }

    toObservable(this.pedido)
      .pipe(
        // El primer pedido sobra si lo guardado ya está en pantalla. "Reintentar" (vez > 0) pide siempre.
        filter(({ filtros, vez }) => !(guardada && vez === 0 && clave(filtros) === guardada.clave)),
        tap(() => {
          this.estado.set('cargando');
          this.carga++;
          // Lo de "Ver más" era de la grilla anterior: su error o su "Cargando…" no siguen en la nueva
          this.cargandoMas.set(false);
          this.errorMas.set(false);
        }),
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

    // El buscador: espera a que la clienta deje de escribir (CA-9). skip(1): el valor inicial ya está en la URL.
    toObservable(this.texto)
      .pipe(
        skip(1),
        debounceTime(300),
        map((t) => t.trim()),
        distinctUntilChanged(),
        esperarNavegacion(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => this.cambiar({ q }));

    // Si la búsqueda cambió desde afuera (se tocó "Catálogo" en la barra), el buscador la sigue. Si la mandó esta
    // pantalla no se toca: la clienta puede haber seguido escribiendo.
    toObservable(this.filtros)
      .pipe(takeUntilDestroyed())
      .subscribe(({ q }) => {
        if (q === this.busquedaEnviada) return;
        this.busquedaEnviada = q;
        this.texto.set(q);
      });

    afterNextRender(() =>
      this.alSalir.onDestroy(this.buscador.atender((escrito) => this.enfocarBuscador(escrito))),
    );

    // La categoría elegida queda a la vista: al llegar desde el inicio puede ser una de las que no entran
    afterRenderEffect(() => {
      this.filtros();
      const fila = this.pestanas()?.nativeElement;
      const elegida = fila?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!fila || !elegida) return;
      fila.scrollLeft = elegida.offsetLeft - (fila.clientWidth - elegida.offsetWidth) / 2;
    });
  }

  /**
   * "Buscar" en la barra (CA-15): sube hasta el buscador, sin tocar los filtros. Si ya se escribió algo mientras se
   * abría el catálogo, sigue desde ahí.
   */
  private enfocarBuscador(escrito: string): void {
    const campo = this.campo().nativeElement;
    if (escrito) {
      campo.value = escrito; // antes del foco: así el cursor queda al final
      this.texto.set(escrito);
    }
    this.ventana.scrollToPosition([0, 0]);
    campo.focus({ preventScroll: true });
  }

  /** Trae las 12 siguientes y las suma abajo, sin perder las que ya se ven (CA-3). */
  protected verMas(): void {
    const filtros = this.filtros();
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    // Si mientras tanto se cargó otra grilla (aunque sea con los mismos filtros), la respuesta, buena
    // o mala, es de la anterior: se ignora
    const carga = this.carga;
    const sigueIgual = () => carga === this.carga;
    this.api.listar(filtros, this.pagina() + 1).subscribe({
      next: (pagina) => {
        if (!sigueIgual()) return;
        this.cargandoMas.set(false);
        this.tarjetas.update((anteriores) => [...anteriores, ...pagina.contenido]);
        this.mostrarPagina(pagina);
      },
      error: () => {
        if (!sigueIgual()) return;
        this.cargandoMas.set(false);
        this.errorMas.set(true);
      },
    });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  /** null es "Todo" (CA-6). */
  protected elegirCategoria(categoriaId: number | null): void {
    this.cambiar({ categoriaId });
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  protected ordenar(evento: Event): void {
    this.cambiar({ orden: (evento.target as HTMLSelectElement).value as Orden });
  }

  /** Vuelve a todo el catálogo, manteniendo el orden elegido (CA-10, CA-11). */
  protected limpiar(): void {
    this.texto.set('');
    this.cambiar({ ...SIN_FILTROS, orden: this.filtros().orden });
  }

  /**
   * Cambia la URL; la grilla se actualiza sola porque lee de ahí. scroll manual: la pantalla no salta arriba con cada
   * toque, que en la columna de la computadora haría perder de vista los colores.
   */
  protected cambiar(cambios: Partial<FiltrosCatalogo>): void {
    this.busquedaEnviada = cambios.q ?? this.filtros().q;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: aUrl({ ...this.filtros(), ...cambios }),
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  /** Muestra hasta qué página se cargó y lo guarda en la memoria del catálogo (CA-15). */
  private mostrarPagina(pagina: Pagina<TarjetaCatalogo>): void {
    this.pagina.set(pagina.pagina);
    this.ultima.set(pagina.ultima);
    this.total.set(pagina.totalElementos);
    this.memoria.guardarGrilla({
      clave: clave(this.filtros()),
      tarjetas: this.tarjetas(),
      pagina: pagina.pagina,
      ultima: pagina.ultima,
      total: pagina.totalElementos,
    });
  }
}

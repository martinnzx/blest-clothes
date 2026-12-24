import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, map, merge, of, startWith, switchMap } from 'rxjs';

import { Pagina } from '../../../../../core/api/pagina';
import { formatearPrecio } from '../../../../../shared/precio';
import { Boton } from '../../../../../shared/ui/boton';
import { Fallo } from '../../../../../shared/ui/fallo';
import { Icono } from '../../../../../shared/ui/icono';
import { Miniatura } from '../../../../../shared/ui/miniatura';
import { agruparPorColor } from '../../../prendas/agrupar-por-color';
import { PrendaDetalle, PrendaTarjeta, PrendasApi, Variante } from '../../../prendas/prendas-api';

/** El talle y color que tocó la dueña, con su prenda. */
export interface Elegida {
  prenda: PrendaDetalle;
  variante: Variante;
}

/**
 * El buscador de prendas de "Nueva venta", a pantalla completa (CA-51 del rediseño visual): buscar, abrir una prenda y
 * tocar un talle y color. Empieza con todas las prendas, así también se puede elegir sin escribir.
 *
 * Vive mientras está abierto: cada vez que se abre, arranca de cero y con el stock al día.
 */
@Component({
  selector: 'app-buscador-de-venta',
  imports: [Boton, Fallo, Icono, Miniatura],
  templateUrl: './buscador.html',
})
export class BuscadorDeVenta {
  private readonly api = inject(PrendasApi);
  protected readonly formatearPrecio = formatearPrecio;

  /** La combinación que se tocó ya tiene todo su stock en la venta. */
  readonly avisoTope = input<string | null>(null);
  readonly elegida = output<Elegida>();
  /** Abrió otra prenda o buscó de nuevo: lo que decía el aviso ya no corresponde. */
  readonly cambio = output<void>();

  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  // ---- Búsqueda (CA-2 y RN-5 de la 005) ----
  protected readonly texto = signal('');
  private readonly escritura = new Subject<string>();
  private readonly reintento = new Subject<void>();
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly resultados = signal<PrendaTarjeta[]>([]);
  private readonly pagina = signal(0);
  protected readonly ultimaPagina = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);
  /** Cambia con cada búsqueda: así un "Ver más" lento no agrega resultados de la búsqueda anterior. */
  private busquedaActual = { q: '' };

  // ---- La prenda abierta, para elegir talle y color ----
  protected readonly abiertaId = signal<number | null>(null);
  protected readonly estadoDetalle = signal<'cargando' | 'listo' | 'error'>('cargando');
  private readonly detalle = signal<PrendaDetalle | null>(null);
  protected readonly colores = computed(() => agruparPorColor(this.detalle()?.variantes ?? []));
  private readonly pedirDetalle = new Subject<number | null>();

  constructor() {
    afterNextRender(() => this.campo().nativeElement.focus());

    merge(
      this.escritura.pipe(debounceTime(300)),
      this.reintento.pipe(map(() => this.texto().trim())),
    )
      .pipe(
        startWith(''),
        switchMap((q) => {
          this.busquedaActual = { q };
          this.cargandoMas.set(false);
          this.errorMas.set(false);
          this.estado.set('cargando');
          this.cerrar();
          // RN-5: no filtramos por activas (una prenda inactiva también se puede vender)
          return this.api.listar({ q, categoriaId: null, activa: null }, 0).pipe(
            map((pagina): Pagina<PrendaTarjeta> | null => pagina),
            catchError(() => of(null)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((pagina) => {
        if (pagina === null) {
          this.estado.set('error');
          return;
        }
        this.resultados.set(pagina.contenido);
        this.mostrarPagina(pagina);
        this.estado.set('listo');
      });

    this.pedirDetalle
      .pipe(
        switchMap((id) => {
          this.detalle.set(null);
          if (id === null) return of(undefined);
          this.estadoDetalle.set('cargando');
          return this.api.detalle(id).pipe(
            map((detalle): PrendaDetalle | null => detalle),
            catchError(() => of(null)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((detalle) => {
        if (detalle === undefined) return;
        this.detalle.set(detalle);
        this.estadoDetalle.set(detalle === null ? 'error' : 'listo');
      });
  }

  protected escribir(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.texto.set(valor);
    this.escritura.next(valor.trim());
  }

  protected reintentar(): void {
    this.reintento.next();
  }

  /** Trae la página siguiente de la búsqueda y la suma abajo. */
  protected verMas(): void {
    const busqueda = this.busquedaActual;
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    this.api
      .listar({ q: busqueda.q, categoriaId: null, activa: null }, this.pagina() + 1)
      .subscribe({
        next: (pagina) => {
          if (busqueda !== this.busquedaActual) return;
          this.cargandoMas.set(false);
          this.resultados.update((anteriores) => [...anteriores, ...pagina.contenido]);
          this.mostrarPagina(pagina);
        },
        error: () => {
          if (busqueda !== this.busquedaActual) return;
          this.cargandoMas.set(false);
          this.errorMas.set(true);
        },
      });
  }

  protected alternar(prendaId: number): void {
    const estabaAbierta = this.abiertaId() === prendaId;
    this.cerrar();
    if (estabaAbierta) return;
    this.abiertaId.set(prendaId);
    this.pedirDetalle.next(prendaId);
  }

  protected reintentarDetalle(): void {
    this.pedirDetalle.next(this.abiertaId());
  }

  protected elegir(variante: Variante): void {
    const prenda = this.detalle();
    if (prenda && variante.stock > 0) this.elegida.emit({ prenda, variante });
  }

  protected quedan(stock: number): string {
    if (stock === 0) return 'Agotado';
    return stock === 1 ? 'Queda 1' : `Quedan ${stock}`;
  }

  protected nombreDe(prenda: string, { talle, color, stock }: Variante): string {
    return `Agregar ${prenda}, ${talle.nombre} ${color.nombre.toLowerCase()}, ${this.quedan(stock).toLowerCase()}`;
  }

  private cerrar(): void {
    this.abiertaId.set(null);
    this.pedirDetalle.next(null);
    this.cambio.emit();
  }

  private mostrarPagina(pagina: Pagina<PrendaTarjeta>): void {
    this.pagina.set(pagina.pagina);
    this.ultimaPagina.set(pagina.ultima);
  }
}

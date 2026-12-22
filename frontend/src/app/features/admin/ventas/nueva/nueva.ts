import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, map, merge, of, switchMap } from 'rxjs';

import { mensajeDeError } from '../../../../core/api/errores';
import { Pagina } from '../../../../core/api/pagina';
import { hoyEnArgentina } from '../../../../shared/fecha';
import { formatearPrecio } from '../../../../shared/precio';
import { Avisos } from '../../../../shared/ui/aviso';
import { Boton } from '../../../../shared/ui/boton';
import { Campo } from '../../../../shared/ui/campo';
import { Chip } from '../../../../shared/ui/chip';
import { Entrada } from '../../../../shared/ui/entrada';
import { PrendaDetalle, PrendaTarjeta, PrendasApi, Variante } from '../../prendas/prendas-api';
import { VentaEnCurso } from '../venta-en-curso';
import { VentasApi } from '../ventas-api';

const ERROR_INCIERTO =
  'No sabemos si la venta se registró. Volvé a tocar Confirmar: no se va a duplicar. Antes de cambiar algo, revisá la lista de ventas.';

/** Entero positivo de hasta 12 dígitos, sin puntos o con punto de miles ("18.000"). */
const TOTAL_VALIDO = /^(?:[1-9]\d{0,11}|[1-9]\d{0,2}(?:\.\d{3}){1,3})$/;

/**
 * Pantalla para registrar una venta desde el celular (HU-005.1 a HU-005.3).
 * Buscar prenda → tocar combinación → confirmar.
 */
@Component({
  selector: 'app-nueva-venta',
  imports: [RouterLink, Boton, Campo, Chip, Entrada],
  templateUrl: './nueva.html',
})
export class Nueva {
  private readonly prendasApi = inject(PrendasApi);
  private readonly ventasApi = inject(VentasApi);
  private readonly router = inject(Router);
  private readonly avisos = inject(Avisos);

  protected readonly formatearPrecio = formatearPrecio;
  protected readonly hoy = hoyEnArgentina();
  protected readonly venta = new VentaEnCurso(this.hoy);
  protected readonly esFechaAnterior = computed(
    () => this.venta.fecha() !== '' && this.venta.fecha() < this.hoy,
  );

  // ---- Buscador de prendas (CA-2, CA-3, RN-5) ----
  protected readonly textoBusqueda = signal('');
  private readonly escritura = new Subject<string>();
  private readonly reintentoBusqueda = new Subject<void>();
  protected readonly estadoBusqueda = signal<'inactivo' | 'cargando' | 'listo' | 'error'>(
    'inactivo',
  );
  protected readonly resultados = signal<PrendaTarjeta[]>([]);

  // ---- Prenda abierta para elegir talle y color ----
  protected readonly prendaAbiertaId = signal<number | null>(null);
  protected readonly estadoDetalle = signal<'inactivo' | 'cargando' | 'listo' | 'error'>(
    'inactivo',
  );
  protected readonly detalleAbierto = signal<PrendaDetalle | null>(null);
  private readonly pedirDetalle = new Subject<number | null>();

  // ---- Total editable (CA-9 a CA-11) ----
  private readonly textoTotalManual = signal<string | null>(null);
  protected readonly textoTotal = computed(() => {
    const manual = this.textoTotalManual();
    if (manual !== null) {
      return manual;
    }
    const subtotal = this.venta.subtotal();
    return subtotal > 0 ? String(subtotal) : '';
  });
  protected readonly errorTotal = computed(() => {
    if (this.venta.lineas().length === 0 || this.textoTotalManual() === null) {
      return null;
    }
    return this.venta.total() === null ? 'Escribí un monto entero mayor que 0.' : null;
  });

  // ---- Envío ----
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);

  constructor() {
    merge(
      this.escritura.pipe(debounceTime(300)),
      this.reintentoBusqueda.pipe(map(() => this.textoBusqueda().trim())),
    )
      .pipe(
        switchMap((q) => {
          if (q === '') {
            this.estadoBusqueda.set('inactivo');
            this.resultados.set([]);
            this.cerrarDetalle();
            return of<Pagina<PrendaTarjeta> | null | undefined>(undefined);
          }
          this.estadoBusqueda.set('cargando');
          this.cerrarDetalle();
          // RN-5: no filtramos por activas (una prenda inactiva también se puede vender)
          return this.prendasApi.listar({ q, categoriaId: null, activa: null }, 0).pipe(
            map((pagina): Pagina<PrendaTarjeta> | null => pagina),
            catchError(() => of(null)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((pagina) => {
        if (pagina === undefined) return;
        if (pagina === null) {
          this.estadoBusqueda.set('error');
          this.resultados.set([]);
          return;
        }
        this.resultados.set(pagina.contenido);
        this.estadoBusqueda.set('listo');
      });

    this.pedirDetalle
      .pipe(
        switchMap((id) => {
          if (id === null) {
            return of<PrendaDetalle | null | undefined>(undefined);
          }
          this.estadoDetalle.set('cargando');
          this.detalleAbierto.set(null);
          return this.prendasApi.detalle(id).pipe(
            map((detalle): PrendaDetalle | null => detalle),
            catchError(() => of(null)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((detalle) => {
        if (detalle === undefined) return;
        if (detalle === null) {
          this.estadoDetalle.set('error');
          return;
        }
        this.detalleAbierto.set(detalle);
        this.estadoDetalle.set('listo');
      });
  }

  protected escribirBusqueda(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.textoBusqueda.set(valor);
    this.escritura.next(valor.trim());
  }

  protected reintentarBusqueda(): void {
    this.reintentoBusqueda.next();
  }

  protected alternarPrenda(prendaId: number): void {
    if (this.prendaAbiertaId() === prendaId) {
      this.cerrarDetalle();
      return;
    }
    this.prendaAbiertaId.set(prendaId);
    this.pedirDetalle.next(prendaId);
  }

  protected reintentarDetalle(): void {
    const id = this.prendaAbiertaId();
    if (id !== null) {
      this.pedirDetalle.next(id);
    }
  }

  protected agregarVariante(prenda: PrendaDetalle, variante: Variante): void {
    if (variante.stock <= 0) return;
    this.venta.agregar({
      varianteId: variante.id,
      prenda: prenda.nombre,
      talle: variante.talle.nombre,
      color: variante.color.nombre,
      precio: prenda.precio,
      stock: variante.stock,
    });
    this.textoTotalManual.set(null);
    this.errorEnvio.set(null);
    this.limpiarBuscador();
  }

  protected cambiarCantidad(varianteId: number, cantidad: number): void {
    this.venta.cambiarCantidad(varianteId, cantidad);
    this.textoTotalManual.set(null);
    this.errorEnvio.set(null);
  }

  protected quitarLinea(varianteId: number): void {
    this.venta.quitar(varianteId);
    this.textoTotalManual.set(null);
    this.errorEnvio.set(null);
  }

  protected escribirTotal(evento: Event): void {
    const crudo = (evento.target as HTMLInputElement).value;
    this.textoTotalManual.set(crudo);
    const limpio = crudo.trim();
    if (TOTAL_VALIDO.test(limpio)) {
      this.venta.escribirTotal(Number(limpio.replaceAll('.', '')));
    } else {
      this.venta.escribirTotal(null);
    }
    this.errorEnvio.set(null);
  }

  protected cambiarFecha(evento: Event): void {
    this.venta.cambiarFecha((evento.target as HTMLInputElement).value);
    this.errorEnvio.set(null);
  }

  protected confirmar(): void {
    if (!this.venta.sePuedeConfirmar() || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.errorEnvio.set(null);

    this.ventasApi.registrar(this.venta.aPedido()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.avisos.mostrar('Venta registrada');
        this.router.navigateByUrl('/admin/ventas');
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
          this.errorEnvio.set(mensajeDeError(error));
        } else {
          this.errorEnvio.set(ERROR_INCIERTO);
        }
      },
    });
  }

  private limpiarBuscador(): void {
    this.textoBusqueda.set('');
    this.escritura.next('');
    this.resultados.set([]);
    this.estadoBusqueda.set('inactivo');
    this.cerrarDetalle();
  }

  private cerrarDetalle(): void {
    this.prendaAbiertaId.set(null);
    this.detalleAbierto.set(null);
    this.estadoDetalle.set('inactivo');
    this.pedirDetalle.next(null);
  }
}

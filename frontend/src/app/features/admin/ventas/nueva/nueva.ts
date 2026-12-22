import { HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, fromEvent, map, merge, of, switchMap } from 'rxjs';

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
import { VentaPendienteStorage } from '../venta-pendiente';
import { PedidoVenta, VentasApi } from '../ventas-api';

const ERROR_INCIERTO =
  'No sabemos si la venta se registró. Tocá "Volver a confirmar": no se va a duplicar.';
const ERROR_INCIERTO_AFUERA =
  'No sabemos si la venta se registró. Entrá a "Nueva venta" y tocá "Volver a confirmar": no se va a duplicar.';
/** "Todas" porque la lista abre en "Hoy", y ahí no aparece una venta con fecha anterior. */
const CONFIRMAR_DESCARTE =
  'Antes de descartarla, revisá en la lista de ventas, en "Todas", si se registró. ¿Descartar esta venta y empezar otra?';

/** Entero positivo de hasta 12 dígitos, sin puntos o con punto de miles ("18.000"). */
const TOTAL_VALIDO = /^(?:[1-9]\d{0,11}|[1-9]\d{0,2}(?:\.\d{3}){1,3})$/;

/**
 * Pantalla para registrar una venta desde el celular (HU-005.1 a HU-005.3).
 * Buscar prenda → tocar combinación → confirmar.
 *
 * Qué pasa al confirmar (CA-8). El pedido se guarda en "pendiente" y la venta no se puede editar:
 *   registrada ─────────▶ a la lista de ventas
 *   rechazada (409...) ─▶ se vuelve a editar: no se registró
 *   incierto (sin red) ─▶ sigue bloqueada; solo se reenvía el MISMO pedido, con la misma clave
 * El pendiente también se guarda en el celular: si sale o se recarga la página, al volver sigue ahí.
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
  private readonly guardada = inject(VentaPendienteStorage);
  private readonly document = inject(DOCUMENT);
  private destruida = false;

  /** Se actualiza si la pantalla queda abierta de un día para el otro. */
  protected readonly hoy = signal(hoyEnArgentina());
  /** true si la dueña eligió la fecha: en ese caso no se la cambiamos. */
  private fechaElegida = false;
  protected readonly venta = new VentaEnCurso(this.hoy());
  protected readonly esFechaAnterior = computed(
    () => this.venta.fecha() !== '' && this.venta.fecha() < this.hoy(),
  );

  // ---- Buscador de prendas (CA-2, CA-3, RN-5) ----
  protected readonly textoBusqueda = signal('');
  private readonly escritura = new Subject<string>();
  private readonly reintentoBusqueda = new Subject<void>();
  protected readonly estadoBusqueda = signal<'inactivo' | 'cargando' | 'listo' | 'error'>(
    'inactivo',
  );
  protected readonly resultados = signal<PrendaTarjeta[]>([]);
  private readonly pagina = signal(0);
  protected readonly ultimaPagina = signal(true);
  protected readonly cargandoMas = signal(false);
  protected readonly errorMas = signal(false);
  /** Cambia con cada búsqueda: así un "Ver más" lento no agrega resultados de la búsqueda anterior. */
  private busquedaActual = { q: '' };
  /** La combinación tocada ya tiene todo su stock en la venta. */
  protected readonly avisoTope = signal<string | null>(null);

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
  /** El pedido enviado que todavía no sabemos si se registró. */
  protected readonly pendiente = signal<PedidoVenta | null>(null);
  /** La venta pendiente viene de antes: el aviso va arriba, porque el botón queda abajo, fuera de la vista. */
  protected readonly recuperada = signal(false);
  /** Ya se registró y se está abriendo la lista de ventas, que con red lenta puede tardar. */
  protected readonly registrada = signal(false);
  protected readonly bloqueada = computed(() => this.pendiente() !== null);

  constructor() {
    this.recuperarPendiente();
    inject(DestroyRef).onDestroy(() => (this.destruida = true));
    fromEvent(this.document, 'visibilitychange')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.actualizarHoy());

    merge(
      this.escritura.pipe(debounceTime(300)),
      this.reintentoBusqueda.pipe(map(() => this.textoBusqueda().trim())),
    )
      .pipe(
        switchMap((q) => {
          this.nuevaBusqueda(q);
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
        this.mostrarPagina(pagina);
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

  /** Trae la página siguiente de la búsqueda y la suma abajo (CA-2). */
  protected verMas(): void {
    const busqueda = this.busquedaActual;
    this.cargandoMas.set(true);
    this.errorMas.set(false);
    this.prendasApi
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

  protected alternarPrenda(prendaId: number): void {
    if (this.prendaAbiertaId() === prendaId) {
      this.cerrarDetalle();
      return;
    }
    this.avisoTope.set(null);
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
    const agregada = this.venta.agregar({
      varianteId: variante.id,
      prenda: prenda.nombre,
      talle: variante.talle.nombre,
      color: variante.color.nombre,
      precio: prenda.precio,
      stock: variante.stock,
    });
    if (!agregada) {
      // La venta no cambió: el total escrito a mano sigue valiendo y no se toca
      this.avisoTope.set(
        `Ya agregaste todo el stock de ${prenda.nombre} (${variante.talle.nombre} · ${variante.color.nombre}).`,
      );
      return;
    }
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
    this.fechaElegida = true;
    this.venta.cambiarFecha((evento.target as HTMLInputElement).value);
    this.errorEnvio.set(null);
  }

  /** Manda la venta o, si el resultado anterior fue incierto, reenvía el mismo pedido con la misma clave. */
  protected confirmar(): void {
    if (this.enviando() || this.registrada()) return;
    let pedido = this.pendiente();
    if (pedido === null) {
      this.actualizarHoy();
      if (!this.venta.sePuedeConfirmar()) return;
      pedido = this.venta.aPedido();
      this.pendiente.set(pedido);
      this.guardada.guardar({ pedido, lineas: this.venta.lineas() });
    }
    const { clave } = pedido;
    this.enviando.set(true);
    this.errorEnvio.set(null);

    // Sin takeUntilDestroyed: si la dueña se va a otra pantalla, igual hay que avisarle cómo terminó
    this.ventasApi.registrar(pedido).subscribe({
      next: () => {
        this.guardada.borrar(clave);
        this.enviando.set(false);
        this.registrada.set(true);
        this.avisos.mostrar('Venta registrada');
        if (!this.seEstaYendo()) {
          this.router.navigateByUrl('/admin/ventas');
        }
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        const rechazada = esRechazo(error);
        if (rechazada) {
          // Seguro no se registró: se puede corregir y confirmar de nuevo
          this.guardada.borrar(clave);
          this.pendiente.set(null);
        }
        this.errorEnvio.set(rechazada ? mensajeDeError(error) : ERROR_INCIERTO);

        // Con un 401, el interceptor la manda al login: el error de esta pantalla no se llega a leer
        const sesionVencida = error instanceof HttpErrorResponse && error.status === 401;
        if (sesionVencida || this.seEstaYendo()) {
          this.avisos.mostrarError(
            rechazada
              ? `La venta no se registró. ${mensajeDeError(error, '')}`.trim()
              : ERROR_INCIERTO_AFUERA,
          );
        }
      },
    });
  }

  /** La salida si no se puede volver a confirmar: por ejemplo, ya vio en la lista que se registró. */
  protected descartar(): void {
    const pedido = this.pendiente();
    if (pedido === null || this.enviando() || !window.confirm(CONFIRMAR_DESCARTE)) return;
    this.guardada.borrar(pedido.clave);
    this.pendiente.set(null);
    this.errorEnvio.set(null);
    this.textoTotalManual.set(null);
    this.fechaElegida = false;
    this.hoy.set(hoyEnArgentina());
    this.venta.vaciar(this.hoy());
  }

  /** Si quedó una venta sin saber si se registró, la muestra bloqueada para volver a confirmarla. */
  private recuperarPendiente(): void {
    const guardada = this.guardada.leer();
    if (guardada === null) return;
    const { pedido, lineas } = guardada;
    this.venta.restaurar(pedido, lineas);
    if (pedido.total !== this.venta.subtotal()) {
      this.textoTotalManual.set(String(pedido.total));
    }
    this.fechaElegida = true; // la fecha es la de esa venta, no la de hoy
    this.pendiente.set(pedido);
    this.recuperada.set(true);
    this.errorEnvio.set(ERROR_INCIERTO);
  }

  /**
   * true si ya salió de la pantalla o está saliendo. Las pantallas se descargan recién al entrar, así que con
   * red lenta puede haber tocado otra sección y seguir viendo esta por un rato.
   */
  private seEstaYendo(): boolean {
    return this.destruida || this.router.currentNavigation() !== null;
  }

  /** Si cambió el día, actualiza "hoy" y también la fecha de la venta, salvo que la dueña la haya elegido. */
  private actualizarHoy(): void {
    this.hoy.set(hoyEnArgentina());
    if (!this.fechaElegida && !this.bloqueada()) {
      this.venta.cambiarFecha(this.hoy());
    }
  }

  private nuevaBusqueda(q: string): void {
    this.busquedaActual = { q };
    this.cargandoMas.set(false);
    this.errorMas.set(false);
    this.avisoTope.set(null);
  }

  private mostrarPagina(pagina: Pagina<PrendaTarjeta>): void {
    this.pagina.set(pagina.pagina);
    this.ultimaPagina.set(pagina.ultima);
  }

  private limpiarBuscador(): void {
    this.nuevaBusqueda('');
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

/**
 * Los 4xx que no dicen qué pasó con la venta: se responden antes de buscarla (sesión vencida, sin permiso,
 * tiempo agotado, demasiados pedidos), así que un envío anterior del mismo pedido pudo haberla registrado.
 */
const SIN_RESPUESTA_DE_LA_VENTA = [401, 403, 408, 429];

/** true si el backend rechazó la venta: seguro no se registró. */
function esRechazo(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    error.status >= 400 &&
    error.status < 500 &&
    !SIN_RESPUESTA_DE_LA_VENTA.includes(error.status)
  );
}

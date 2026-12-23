import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { fromEvent, map } from 'rxjs';

import { mensajeDeError } from '../../../../core/api/errores';
import { hoyEnArgentina } from '../../../../shared/fecha';
import { formatearPrecio } from '../../../../shared/precio';
import { AccionFija, AccionesFijas } from '../../../../shared/ui/accion-fija';
import { Avisos } from '../../../../shared/ui/aviso';
import { Boton } from '../../../../shared/ui/boton';
import { Campo } from '../../../../shared/ui/campo';
import { Chip } from '../../../../shared/ui/chip';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { Contador } from '../../../../shared/ui/contador';
import { Entrada } from '../../../../shared/ui/entrada';
import { Icono } from '../../../../shared/ui/icono';
import { Miniatura } from '../../../../shared/ui/miniatura';
import { Pesos } from '../../../../shared/ui/pesos';
import { EncabezadoPropio } from '../../layout/encabezado-propio';
import { ItemParaAgregar, LineaEnCurso, VentaEnCurso } from '../venta-en-curso';
import { VentaPendienteStorage } from '../venta-pendiente';
import { PedidoVenta, VentasApi } from '../ventas-api';
import { BuscadorDeVenta, Elegida } from './buscador/buscador';

const ERROR_INCIERTO =
  'No sabemos si la venta se registró. Tocá "Volver a confirmar": no se va a duplicar.';
const ERROR_INCIERTO_AFUERA =
  'No sabemos si la venta se registró. Entrá a "Nueva venta" y tocá "Volver a confirmar": no se va a duplicar.';

/** Marca, en el historial, que el buscador se abrió desde la venta. Sobrevive a una recarga. */
const DESDE_LA_VENTA = 'desdeLaVenta';

/**
 * La foto viaja con la línea, así también está en una venta recuperada. No es parte de VentaEnCurso, que solo sabe de
 * reglas: una venta guardada antes de este cambio no la tiene.
 */
interface ItemConFoto extends ItemParaAgregar {
  portadaUrl: string | null;
}

/** Entero positivo de hasta 12 dígitos, sin puntos o con punto de miles ("18.000"). */
const TOTAL_VALIDO = /^(?:[1-9]\d{0,11}|[1-9]\d{0,2}(?:\.\d{3}){1,3})$/;

/**
 * Pantalla para registrar una venta desde el celular (HU-005.1 a HU-005.3).
 * Agregar prenda (BuscadorDeVenta, a pantalla completa) → tocar talle y color → confirmar.
 *
 * Qué pasa al confirmar (CA-8). El pedido se guarda en "pendiente" y la venta no se puede editar:
 *   registrada ─────────▶ a la lista de ventas
 *   rechazada (409...) ─▶ se vuelve a editar: no se registró
 *   incierto (sin red) ─▶ sigue bloqueada; solo se reenvía el MISMO pedido, con la misma clave
 * El pendiente también se guarda en el celular: si sale o se recarga la página, al volver sigue ahí.
 */
@Component({
  selector: 'app-nueva-venta',
  imports: [
    AccionFija,
    Boton,
    BuscadorDeVenta,
    Campo,
    Chip,
    Contador,
    Entrada,
    Icono,
    Miniatura,
    Pesos,
  ],
  templateUrl: './nueva.html',
})
export class Nueva {
  private readonly ventasApi = inject(VentasApi);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly confirmacion = inject(Confirmacion);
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

  // ---- Buscador de prendas, a pantalla completa (CA-51 del rediseño visual) ----
  private readonly pidioBuscar = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.has('agregar'))),
    { requireSync: true },
  );
  /** Vive en la URL (?agregar=1): así el Atrás del celular lo cierra y vuelve a la venta. */
  protected readonly buscando = computed(() => this.pidioBuscar() && !this.bloqueada());
  /** Volver tarda un instante: sin esto, un doble toque sumaría dos unidades y saldría también de la venta. */
  private cerrando = false;
  /** La combinación tocada ya tiene todo su stock en la venta. */
  protected readonly avisoTope = signal<string | null>(null);
  private readonly botonAgregar = viewChild('botonAgregar', { read: ElementRef<HTMLElement> });
  private readonly errorDelEnvio = viewChild<ElementRef<HTMLElement>>('errorDelEnvio');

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
  protected readonly ayudaTotal = computed(() => {
    const subtotal = this.venta.subtotal();
    return this.venta.total() === subtotal
      ? 'Cambialo si hiciste un descuento.'
      : `Las prendas suman ${formatearPrecio(subtotal)}.`;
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
  /** La venta pendiente viene de antes, y todavía no se volvió a confirmar. */
  protected readonly recuperada = signal(false);
  /** Ya se registró y se está abriendo la lista de ventas, que con red lenta puede tardar. */
  protected readonly registrada = signal(false);
  protected readonly bloqueada = computed(() => this.pendiente() !== null);
  protected readonly textoConfirmar = computed(() => {
    if (this.registrada()) return 'Venta registrada';
    if (this.enviando()) return 'Registrando…';
    if (this.pendiente()) return 'Volver a confirmar';
    const total = this.venta.total();
    return this.venta.sePuedeConfirmar() && total !== null
      ? `Confirmar venta por ${formatearPrecio(total)}`
      : 'Confirmar venta';
  });

  constructor() {
    this.recuperarPendiente();
    const encabezado = inject(EncabezadoPropio);
    const devolverBarra = inject(AccionesFijas).sumar(); // el buscador tampoco lleva la barra
    inject(DestroyRef).onDestroy(() => {
      this.destruida = true;
      encabezado.poner(null);
      devolverBarra();
    });
    effect(() =>
      encabezado.poner(
        this.buscando()
          ? {
              titulo: 'Agregar prenda',
              nombreVolver: 'Volver a la venta',
              volver: () => this.cerrarBuscador(),
            }
          : null,
      ),
    );
    // Con la venta bloqueada no se abre. Se limpia la URL para que tampoco se abra solo al descartarla.
    effect(() => {
      if (this.pidioBuscar() && this.bloqueada()) this.sacarDeLaUrl();
    });
    // Al cerrarse, por donde sea, el foco vuelve al botón que lo abrió
    let estabaBuscando = false;
    afterRenderEffect(() => {
      const buscando = this.buscando();
      if (!buscando) this.cerrando = false;
      if (estabaBuscando && !buscando) {
        this.botonAgregar()?.nativeElement.focus({ preventScroll: true });
      }
      estabaBuscando = buscando;
    });
    // El botón está fijo abajo: el error puede quedar fuera de la vista. El de una venta recuperada ya se avisa arriba.
    afterRenderEffect(() => {
      const error = this.errorDelEnvio()?.nativeElement;
      if (!this.recuperada()) error?.scrollIntoView?.({ block: 'center' });
    });
    fromEvent(this.document, 'visibilitychange')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.actualizarHoy());
  }

  protected abrirBuscador(): void {
    if (this.bloqueada()) return;
    this.avisoTope.set(null);
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: { agregar: 1 },
      state: { [DESDE_LA_VENTA]: true },
    });
  }

  /**
   * Vuelve a la venta. Si se abrió desde ella, es lo mismo que el Atrás: así no quedan pasos de más en el historial.
   * Si se entró directo con el link, no hay un paso anterior al que volver.
   */
  protected cerrarBuscador(): void {
    if (this.cerrando) return;
    this.cerrando = true;
    const estado = this.location.getState() as Record<string, unknown> | null;
    if (estado?.[DESDE_LA_VENTA]) this.location.back();
    else this.sacarDeLaUrl();
  }

  private sacarDeLaUrl(): void {
    void this.router.navigate([], { relativeTo: this.ruta, queryParams: {}, replaceUrl: true });
  }

  protected agregar({ prenda, variante }: Elegida): void {
    if (!this.buscando() || this.cerrando) return;
    const combinacion = `${prenda.nombre}, ${variante.talle.nombre} ${variante.color.nombre.toLowerCase()}`;
    const item: ItemConFoto = {
      varianteId: variante.id,
      prenda: prenda.nombre,
      talle: variante.talle.nombre,
      color: variante.color.nombre,
      precio: prenda.precio,
      stock: variante.stock,
      portadaUrl: prenda.fotos[0]?.urlMiniatura ?? null,
    };
    if (!this.venta.agregar(item)) {
      // La venta no cambió: el total escrito a mano sigue valiendo y no se toca
      this.avisoTope.set(`Ya agregaste todo el stock de ${combinacion}.`);
      return;
    }
    this.textoTotalManual.set(null);
    this.errorEnvio.set(null);
    this.avisos.mostrar(`Agregaste ${combinacion}`); // con varias prendas, la nueva queda abajo
    this.cerrarBuscador();
  }

  protected fotoDe(linea: LineaEnCurso): string | null {
    return (linea as Partial<ItemConFoto>).portadaUrl ?? null;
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
    this.recuperada.set(false); // ya la está confirmando: el aviso de arriba no hace falta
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
  protected async descartar(): Promise<void> {
    const clave = this.pendiente()?.clave;
    const si = await this.confirmacion.preguntar({
      titulo: '¿Descartar esta venta?',
      // "Todas" porque la lista abre en "Hoy", y ahí no aparece una venta con fecha anterior
      detalle: 'Antes, revisá en la lista de ventas, en "Todas", si se registró.',
      accion: 'Descartar',
      peligro: true,
    });
    const pedido = this.pendiente();
    if (!si || pedido === null || pedido.clave !== clave) return;
    if (this.enviando() || this.registrada()) return;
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

import { computed, signal } from '@angular/core';

import { hoyEnArgentina } from '../../../shared/fecha';
import { generarUuid } from '../../../shared/uuid';
import { MedioPago, PedidoVenta } from './ventas-api';

export interface ItemParaAgregar {
  varianteId: number;
  prenda: string;
  talle: string;
  color: string;
  precio: number;
  stock: number;
}

export interface LineaEnCurso extends ItemParaAgregar {
  cantidad: number;
}

const CANTIDAD_MAXIMA = 999;
const TOTAL_MAXIMO = 999_999_999_999;

/**
 * Estado y reglas de la venta que la dueña está armando, separado de la pantalla y del HTTP.
 * Maneja líneas, tope de stock, total editable con aviso de descuento (CA-11) y clave de
 * idempotencia que se renueva con cada cambio (CA-8).
 */
export class VentaEnCurso {
  private readonly _lineas = signal<LineaEnCurso[]>([]);
  private readonly _fecha: ReturnType<typeof signal<string>>;
  private readonly _medioPago = signal<MedioPago | null>(null);
  private readonly _totalEditado = signal<{ activo: boolean; valor: number | null }>({
    activo: false,
    valor: null,
  });
  private readonly _avisoDescuento = signal(false);
  private readonly _clave: ReturnType<typeof signal<string>>;

  readonly lineas = this._lineas.asReadonly();
  readonly fecha: ReturnType<ReturnType<typeof signal<string>>['asReadonly']>;
  readonly medioPago = this._medioPago.asReadonly();
  readonly avisoDescuento = this._avisoDescuento.asReadonly();
  readonly clave: ReturnType<ReturnType<typeof signal<string>>['asReadonly']>;

  readonly subtotal = computed(() =>
    this._lineas().reduce((acum, l) => acum + l.precio * l.cantidad, 0),
  );

  /** El total a cobrar: el escrito a mano si fue editado, o el subtotal calculado. */
  readonly total = computed<number | null>(() => {
    const editado = this._totalEditado();
    return editado.activo ? editado.valor : this.subtotal();
  });

  readonly sePuedeConfirmar = computed(() => {
    const total = this.total();
    return (
      this._lineas().length > 0 &&
      this._fecha().trim().length > 0 &&
      total !== null &&
      Number.isInteger(total) &&
      total > 0 &&
      total <= TOTAL_MAXIMO
    );
  });

  constructor(
    fechaInicial: string = hoyEnArgentina(),
    private readonly generarClave: () => string = generarUuid,
  ) {
    this._fecha = signal(fechaInicial);
    this.fecha = this._fecha.asReadonly();
    this._clave = signal(generarClave());
    this.clave = this._clave.asReadonly();
  }

  /**
   * Agrega la combinación con cantidad 1, o suma 1 si ya estaba (sin pasar el stock ni 999).
   * Devuelve false si no cambió nada, porque ya está todo el stock en la venta.
   */
  agregar(item: ItemParaAgregar): boolean {
    const tope = Math.min(item.stock, CANTIDAD_MAXIMA);
    if (tope < 1) {
      return false;
    }

    const existentes = this._lineas();
    const actual = existentes.find((l) => l.varianteId === item.varianteId);

    if (actual) {
      if (actual.cantidad >= tope) {
        return false;
      }
      this._lineas.set(
        existentes.map((l) =>
          l.varianteId === item.varianteId ? { ...l, cantidad: l.cantidad + 1 } : l,
        ),
      );
    } else {
      this._lineas.set([...existentes, { ...item, cantidad: 1 }]);
    }

    this.alCambiarLineas();
    return true;
  }

  /** Cambia la cantidad de una línea, acotándola entre 1 y min(stock, 999). */
  cambiarCantidad(varianteId: number, nuevaCantidad: number): void {
    const existentes = this._lineas();
    const actual = existentes.find((l) => l.varianteId === varianteId);
    if (!actual || !Number.isFinite(nuevaCantidad)) {
      return;
    }

    const tope = Math.min(actual.stock, CANTIDAD_MAXIMA);
    const acotada = Math.max(1, Math.min(tope, Math.trunc(nuevaCantidad)));
    if (acotada === actual.cantidad) {
      return;
    }

    this._lineas.set(
      existentes.map((l) => (l.varianteId === varianteId ? { ...l, cantidad: acotada } : l)),
    );
    this.alCambiarLineas();
  }

  quitar(varianteId: number): void {
    const existentes = this._lineas();
    const restantes = existentes.filter((l) => l.varianteId !== varianteId);
    if (restantes.length === existentes.length) {
      return;
    }
    this._lineas.set(restantes);
    this.alCambiarLineas();
  }

  /** Establece el total a mano (CA-10). null o un número inválido deshabilita Confirmar. */
  escribirTotal(valor: number | null): void {
    const actual = this._totalEditado();
    if (actual.activo && Object.is(actual.valor, valor)) {
      return;
    }
    this._totalEditado.set({ activo: true, valor });
    this._avisoDescuento.set(false);
    this.renovarClave();
  }

  descartarAvisoDescuento(): void {
    this._avisoDescuento.set(false);
  }

  cambiarFecha(fecha: string): void {
    if (fecha === this._fecha()) {
      return;
    }
    this._fecha.set(fecha);
    this.renovarClave();
  }

  elegirMedioPago(medioPago: MedioPago | null): void {
    if (medioPago === this._medioPago()) {
      return;
    }
    this._medioPago.set(medioPago);
    this.renovarClave();
  }

  /** Tocar el medio ya elegido lo deselecciona (CA-12). */
  alternarMedioPago(medioPago: MedioPago): void {
    this.elegirMedioPago(this._medioPago() === medioPago ? null : medioPago);
  }

  /** Vuelve a mostrar una venta ya enviada, tal como estaba y con su misma clave (ver VentaPendienteStorage). */
  restaurar(pedido: PedidoVenta, lineas: LineaEnCurso[]): void {
    this._lineas.set(lineas);
    this._fecha.set(pedido.fecha);
    this._medioPago.set(pedido.medioPago);
    const conDescuento = pedido.total !== this.subtotal();
    this._totalEditado.set({ activo: conDescuento, valor: conDescuento ? pedido.total : null });
    this._avisoDescuento.set(false);
    this._clave.set(pedido.clave);
  }

  /** Empieza otra venta desde cero, con una clave nueva. */
  vaciar(fecha: string): void {
    this._lineas.set([]);
    this._fecha.set(fecha);
    this._medioPago.set(null);
    this._totalEditado.set({ activo: false, valor: null });
    this._avisoDescuento.set(false);
    this.renovarClave();
  }

  /** Arma el cuerpo listo para enviar a POST /api/admin/ventas. */
  aPedido(): PedidoVenta {
    const total = this.total();
    if (!this.sePuedeConfirmar() || total === null) {
      throw new Error('La venta no se puede confirmar en este estado');
    }
    return {
      clave: this._clave(),
      fecha: this._fecha(),
      total,
      medioPago: this._medioPago(),
      lineas: this._lineas().map((l) => ({
        varianteId: l.varianteId,
        cantidad: l.cantidad,
      })),
    };
  }

  private alCambiarLineas(): void {
    if (this._totalEditado().activo) {
      this._totalEditado.set({ activo: false, valor: null });
      this._avisoDescuento.set(true);
    }
    this.renovarClave();
  }

  private renovarClave(): void {
    this._clave.set(this.generarClave());
  }
}

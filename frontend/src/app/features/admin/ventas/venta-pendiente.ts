import { Service } from '@angular/core';

import { LineaEnCurso } from './venta-en-curso';
import { PedidoVenta } from './ventas-api';

/** Una venta enviada que todavía no sabemos si se registró: el pedido y lo que hace falta para mostrarla. */
export interface VentaPendiente {
  pedido: PedidoVenta;
  lineas: LineaEnCurso[];
}

const CLAVE = 'blest_venta_pendiente';

/**
 * Guarda en el celular la venta enviada, hasta saber si se registró. Sin esto, si se recarga la página o el
 * celular descarta la pestaña, se pierde la clave de idempotencia: la dueña cargaría la venta de nuevo, con
 * otra clave, y quedaría duplicada (CA-8). Si el navegador no deja guardar, la pantalla funciona igual.
 */
@Service()
export class VentaPendienteStorage {
  leer(): VentaPendiente | null {
    try {
      const venta = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as VentaPendiente | null;
      const valida =
        typeof venta?.pedido?.clave === 'string' &&
        Array.isArray(venta.lineas) &&
        venta.lineas.length > 0;
      return valida ? venta : null;
    } catch {
      return null;
    }
  }

  guardar(venta: VentaPendiente): void {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(venta));
    } catch {
      // Sin lugar o sin permiso para guardar: se sigue solo con lo que hay en memoria
    }
  }

  /** Solo borra si es la venta de esa clave: puede haber otra más nueva guardada. */
  borrar(clave: string): void {
    if (this.leer()?.pedido.clave === clave) {
      localStorage.removeItem(CLAVE);
    }
  }
}

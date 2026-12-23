import { fechaCompleta, hoyEnArgentina } from '../../../shared/fecha';
import { VentaTarjeta } from './ventas-api';

export interface DiaDeVentas {
  /** ISO: "2026-12-19". */
  fecha: string;
  /** "Hoy", "Ayer" o "Sábado 19 de diciembre". */
  titulo: string;
  ventas: VentaTarjeta[];
}

/**
 * Las ventas agrupadas por día, en el orden en que vienen (CA-48 del rediseño visual). Recibe todas las que están en
 * pantalla, no solo la última página: así, un día que quedó cortado por "Ver más" sigue siendo uno solo.
 */
export function agruparPorDia(
  ventas: readonly VentaTarjeta[],
  hoy = hoyEnArgentina(),
): DiaDeVentas[] {
  const dias = new Map<string, DiaDeVentas>();
  for (const venta of ventas) {
    const { fecha } = venta;
    const dia = dias.get(fecha) ?? { fecha, titulo: tituloDe(fecha, hoy), ventas: [] };
    dia.ventas.push(venta);
    dias.set(fecha, dia);
  }
  return [...dias.values()];
}

function tituloDe(fecha: string, hoy: string): string {
  if (fecha === hoy) return 'Hoy';
  if (fecha === diaAnterior(hoy)) return 'Ayer';
  return fechaCompleta(fecha, hoy);
}

/** En UTC, donde todos los días duran 24 horas. */
function diaAnterior(iso: string): string {
  const dia = new Date(`${iso}T00:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() - 1);
  return dia.toISOString().slice(0, 10);
}

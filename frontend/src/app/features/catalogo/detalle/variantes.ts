import { VarianteCatalogo } from '../catalogo-api';

/**
 * La lógica de elegir talle y color en el detalle (HU-003.5), como funciones puras: reciben las
 * variantes y lo elegido, y devuelven qué mostrar. No saben nada de Angular, así se prueban solas.
 *
 * Regla: una opción se puede elegir si existe una variante CON STOCK que la combine con lo que ya
 * está elegido del otro lado. Elegido "Negro", el talle M se tacha si "M negro" está agotado, aunque
 * haya "M blanco" (CA-19).
 */

export interface OpcionTalle {
  id: number;
  nombre: string;
  /** false = se muestra tachado y no se puede tocar (CA-18). */
  elegible: boolean;
}

export interface OpcionColor extends OpcionTalle {
  muestra: string;
}

/** Los talles de la prenda en su orden (S < M < L…), sin repetir. */
export function tallesDe(variantes: VarianteCatalogo[], colorId: number | null): OpcionTalle[] {
  const talles = new Map<number, OpcionTalle & { orden: number }>();
  for (const v of variantes) {
    const elegible = v.disponible && (colorId === null || v.colorId === colorId);
    const ya = talles.get(v.talleId);
    talles.set(v.talleId, {
      id: v.talleId,
      nombre: v.talle,
      orden: v.talleOrden,
      elegible: (ya?.elegible ?? false) || elegible,
    });
  }
  return [...talles.values()]
    .sort((a, b) => a.orden - b.orden || a.id - b.id)
    .map(({ id, nombre, elegible }) => ({ id, nombre, elegible }));
}

/** Los colores de la prenda por nombre, sin repetir. */
export function coloresDe(variantes: VarianteCatalogo[], talleId: number | null): OpcionColor[] {
  const colores = new Map<number, OpcionColor>();
  for (const v of variantes) {
    const elegible = v.disponible && (talleId === null || v.talleId === talleId);
    const ya = colores.get(v.colorId);
    colores.set(v.colorId, {
      id: v.colorId,
      nombre: v.color,
      muestra: v.muestra,
      elegible: (ya?.elegible ?? false) || elegible,
    });
  }
  return [...colores.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/**
 * El aviso de stock bajo de la combinación elegida (CA-20), o null. Solo con talle Y color elegidos:
 * antes no hay una variante concreta de la que hablar.
 */
export function avisoDe(
  variantes: VarianteCatalogo[],
  talleId: number | null,
  colorId: number | null,
): string | null {
  if (talleId === null || colorId === null) return null;
  const elegida = variantes.find(
    (v) => v.talleId === talleId && v.colorId === colorId && v.disponible,
  );
  switch (elegida?.aviso) {
    case 'ULTIMA_UNIDAD':
      return 'Última unidad en este talle y color';
    case 'ULTIMAS_UNIDADES':
      return 'Últimas unidades en este talle y color';
    default:
      return null;
  }
}

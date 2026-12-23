import { Variante } from './prendas-api';

export interface VariantesDeUnColor {
  color: Variante['color'];
  variantes: Variante[];
}

/** Los colores por nombre, y adentro sus talles en el orden en que vienen. */
export function agruparPorColor(variantes: readonly Variante[]): VariantesDeUnColor[] {
  const grupos = new Map<number, VariantesDeUnColor>();
  for (const variante of variantes) {
    const grupo = grupos.get(variante.color.id) ?? { color: variante.color, variantes: [] };
    grupo.variantes.push(variante);
    grupos.set(variante.color.id, grupo);
  }
  return [...grupos.values()].sort((a, b) => a.color.nombre.localeCompare(b.color.nombre, 'es'));
}

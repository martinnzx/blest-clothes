/**
 * Un id de la URL: solo un entero positivo que entre sin redondeos en un número de JavaScript (y en
 * el Long del backend). Cualquier otra cosa ("12abc", "0", 20 dígitos) es null: el backend la
 * rechazaría con un 400, y la pantalla quedaría en un error que "Reintentar" no arregla.
 */
export function idDeUrl(valor: string | null): number | null {
  if (valor === null || !/^\d+$/.test(valor)) return null;
  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

/** Stock: un entero de 0 en adelante, sin decimales (RN-1 de la 002). */
export const STOCK_VALIDO = /^\d{1,9}$/;
export const STOCK_INVALIDO = 'El stock tiene que ser un número entero, de 0 en adelante';
const STOCK_MAXIMO = 999_999_999;

/** El stock escrito más o menos uno, sin bajar de 0. Si lo escrito no es un número, parte del guardado. */
export function moverStock(escrito: string, guardado: number, paso: -1 | 1): string {
  const texto = escrito.trim();
  const actual = STOCK_VALIDO.test(texto) ? Number(texto) : guardado;
  return String(Math.min(STOCK_MAXIMO, Math.max(0, actual + paso)));
}

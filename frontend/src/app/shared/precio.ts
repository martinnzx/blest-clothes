/**
 * "$ 18.000": pesos enteros con el punto de miles de Argentina.
 * Lo usan el panel (002) y el catálogo público (003), por eso vive en shared/.
 */
export function formatearPrecio(precio: number): string {
  return `$ ${new Intl.NumberFormat('es-AR').format(precio)}`;
}

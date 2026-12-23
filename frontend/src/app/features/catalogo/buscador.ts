import { Service } from '@angular/core';

/**
 * Une "Buscar", que está en el marco, con el campo de búsqueda, que está en el catálogo (CA-15 del rediseño visual).
 *
 * Si el catálogo ya está abierto, el campo se enfoca en el mismo toque: es lo que pide iOS para mostrar el teclado.
 * Si no, el pedido queda anotado y se cumple cuando el catálogo termina de abrirse.
 */
@Service()
export class Buscador {
  private enfocar: (() => void) | null = null;
  private pendiente = false;

  pedir(): void {
    if (this.enfocar) this.enfocar();
    else this.pendiente = true;
  }

  /** La pantalla que tiene el campo dice cómo enfocarlo. Devuelve cómo dejar de atender, para cuando se cierra. */
  atender(enfocar: () => void): () => void {
    this.enfocar = enfocar;
    if (this.pendiente) {
      this.pendiente = false;
      enfocar();
    }
    return () => {
      if (this.enfocar === enfocar) this.enfocar = null;
    };
  }
}

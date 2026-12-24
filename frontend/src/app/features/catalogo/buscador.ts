import { DOCUMENT, Service, inject } from '@angular/core';

/**
 * Une "Buscar", que está en el marco, con el campo de búsqueda, que está en el catálogo (CA-15 del rediseño visual).
 *
 * Si el catálogo ya está abierto, el campo se enfoca en el mismo toque: es lo que pide iOS para mostrar el teclado.
 * Si no, el pedido queda anotado y se cumple cuando el catálogo termina de abrirse. Mientras tanto se enfoca un campo
 * provisorio, que no se ve: así iOS abre el teclado, y lo deja abierto al pasar el foco al de verdad.
 */
@Service()
export class Buscador {
  private readonly documento = inject(DOCUMENT);
  private enfocar: (() => void) | null = null;
  private pendiente = false;
  private provisorio: HTMLInputElement | null = null;

  pedir(): void {
    if (this.enfocar) {
      this.enfocar();
      return;
    }
    this.pendiente = true;
    this.abrirTeclado();
  }

  /** La pantalla que tiene el campo dice cómo enfocarlo. Devuelve cómo dejar de atender, para cuando se cierra. */
  atender(enfocar: () => void): () => void {
    this.enfocar = enfocar;
    if (this.pendiente) {
      this.pendiente = false;
      enfocar();
      this.sacarProvisorio(); // recién ahora: si se saca antes de pasar el foco, el teclado se cierra
    }
    return () => {
      if (this.enfocar === enfocar) this.enfocar = null;
    };
  }

  private abrirTeclado(): void {
    this.sacarProvisorio();
    const provisorio = this.documento.createElement('input');
    provisorio.type = 'search';
    provisorio.setAttribute('aria-label', 'Buscar prendas');
    provisorio.className = 'pointer-events-none fixed top-0 left-0 opacity-0';
    // Si se cierra el teclado antes de que abra el catálogo
    provisorio.addEventListener('blur', () => this.sacarProvisorio());
    this.documento.body.append(provisorio);
    this.provisorio = provisorio;
    provisorio.focus({ preventScroll: true });
  }

  private sacarProvisorio(): void {
    const provisorio = this.provisorio;
    this.provisorio = null; // antes de sacarlo: al sacarlo con el foco puesto, vuelve a avisar que lo perdió
    provisorio?.remove();
  }
}

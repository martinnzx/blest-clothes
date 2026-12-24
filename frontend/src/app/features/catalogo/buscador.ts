import { DOCUMENT, Service, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';

const CATALOGO = '/prendas';

/**
 * Une "Buscar", que está en el marco, con el campo de búsqueda, que está en el catálogo (CA-15 del rediseño visual).
 *
 * Si el catálogo ya está abierto, el campo se enfoca en el mismo toque: es lo que pide iOS para mostrar el teclado.
 * Si no, el pedido queda anotado y se cumple cuando el catálogo termina de abrirse. Mientras tanto se enfoca un campo
 * provisorio, que no se ve: así iOS abre el teclado, y lo deja abierto al pasar el foco al de verdad. Lo que se
 * escriba ahí también pasa. Si el catálogo no se abre, el pedido se olvida.
 */
@Service()
export class Buscador {
  private readonly documento = inject(DOCUMENT);
  private enfocar: ((escrito: string) => void) | null = null;
  private pendiente = false;
  private provisorio: HTMLInputElement | null = null;
  /** Lo que se escribió en el provisorio. Aparte, porque el campo se saca si se cierra el teclado. */
  private escrito = '';

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((evento) => {
        if (this.pendiente && noAbrioElCatalogo(evento)) this.olvidar();
      });
  }

  pedir(): void {
    if (this.enfocar) {
      this.enfocar('');
      return;
    }
    this.pendiente = true;
    this.abrirTeclado();
  }

  /**
   * La pantalla que tiene el campo dice cómo enfocarlo; recibe lo que ya se escribió, o '' si no se escribió nada.
   * Devuelve cómo dejar de atender, para cuando se cierra.
   */
  atender(enfocar: (escrito: string) => void): () => void {
    this.enfocar = enfocar;
    if (this.pendiente) {
      enfocar(this.escrito);
      this.olvidar(); // recién ahora: si el provisorio se saca antes de pasar el foco, el teclado se cierra
    }
    return () => {
      if (this.enfocar === enfocar) this.enfocar = null;
    };
  }

  private olvidar(): void {
    this.pendiente = false;
    this.escrito = '';
    this.sacarProvisorio();
  }

  private abrirTeclado(): void {
    this.sacarProvisorio();
    const provisorio = this.documento.createElement('input');
    provisorio.type = 'search';
    provisorio.value = this.escrito;
    provisorio.setAttribute('aria-label', 'Buscar prendas');
    provisorio.className = 'pointer-events-none fixed top-0 left-0 opacity-0';
    provisorio.addEventListener('input', () => (this.escrito = provisorio.value));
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

/**
 * Terminó en otra pantalla, o falló. Si solo lo reemplazó otro cambio de pantalla, todavía no se sabe: puede ser el
 * de "Buscar", que reemplazó al anterior.
 */
function noAbrioElCatalogo(evento: unknown): boolean {
  if (evento instanceof NavigationEnd) {
    return evento.urlAfterRedirects.split(/[?#]/)[0] !== CATALOGO;
  }
  if (evento instanceof NavigationCancel) {
    return (
      evento.code !== NavigationCancellationCode.SupersededByNewNavigation &&
      evento.code !== NavigationCancellationCode.Redirect
    );
  }
  return evento instanceof NavigationError || evento instanceof NavigationSkipped;
}

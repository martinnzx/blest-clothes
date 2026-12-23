import { DOCUMENT, Service, inject, signal } from '@angular/core';

/** Lo que tapa como mínimo un teclado en pantalla, en px. Lo que mide menos es otra cosa (una barra del navegador). */
const ALTO_MINIMO = 120;

/**
 * Si el teclado del celular está abierto. El teclado no achica la página, solo la parte que se ve: al deslizar, lo
 * que está fijo abajo aparecía flotando, con un espacio vacío hasta el teclado. Por eso, mientras tanto, se esconde.
 *
 * Se mide el alto que se ve, y no el foco: en Android se puede cerrar el teclado y el campo sigue enfocado.
 */
@Service()
export class Teclado {
  private readonly _abierto = signal(false);
  readonly abierto = this._abierto.asReadonly();

  constructor() {
    const documento = inject(DOCUMENT);
    const visible = documento.defaultView?.visualViewport;
    if (!visible) return; // un navegador viejo, o los tests: lo de abajo queda siempre a la vista
    const medir = () => {
      // Por la escala: al agrandar la página con dos dedos también se ve una parte más chica
      const tapado = documento.documentElement.clientHeight - visible.height * visible.scale;
      this._abierto.set(tapado > ALTO_MINIMO);
    };
    visible.addEventListener('resize', medir);
    medir();
  }
}

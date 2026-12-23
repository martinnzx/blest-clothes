/**
 * jsdom (el navegador de los tests) no implementa showModal() ni close() del <dialog>; los navegadores de
 * verdad sí. Este reemplazo mínimo abre, cierra y avisa con el evento "close" un instante después, como ellos.
 * Se llama en un beforeAll.
 */
export function simularDialogo(): void {
  const proto = HTMLDialogElement.prototype;
  proto.showModal = function (this: HTMLDialogElement) {
    if (this.open) throw new Error('InvalidStateError: el dialog ya está abierto');
    this.open = true;
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event('close')));
  };
}

/** Escape: el navegador cierra el dialog solo, y avisa con "close". */
export function apretarEscape(dialogo: HTMLDialogElement): void {
  dialogo.close();
}

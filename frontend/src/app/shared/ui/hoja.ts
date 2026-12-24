import { Component, DestroyRef, ElementRef, inject, input, output, viewChild } from '@angular/core';

import { HojaALaVista } from './atras-cierra-hoja';

/**
 * Una hoja que sube desde abajo, al alcance del pulgar: los filtros y las confirmaciones.
 *
 * Es un <dialog> nativo abierto con showModal(): el navegador pone el fondo oscuro, deja el foco adentro,
 * la cierra con Escape y, al cerrarla, devuelve el foco al botón que la abrió. Sin librerías. Acá se suma
 * lo que falta: cerrarla tocando afuera o con el Atrás del celular (atras-cierra-hoja.ts), y que la pantalla de
 * atrás no se deslice (styles.css).
 *
 *   <app-hoja #hoja titulo="titulo-filtros" (cerrada)="...">
 *     <h2 id="titulo-filtros">Filtros</h2> ...
 *   </app-hoja>
 *   <button (click)="hoja.abrir()">Filtrar</button>
 */
@Component({
  selector: 'app-hoja',
  // El dialog no lleva padding: así, un toque que cae en él y no en la caja de adentro fue afuera de la hoja
  template: `
    <dialog
      #dialogo
      [attr.aria-labelledby]="titulo()"
      [attr.aria-describedby]="detalle()"
      class="m-0 mt-auto max-h-[85dvh] w-full max-w-none overscroll-contain rounded-t-[1.25rem] bg-fondo text-tinta backdrop:bg-tinta/50 open:animate-subir sm:m-auto sm:max-w-md sm:rounded-[1.25rem]"
      (click)="alTocar($event)"
      (close)="alCerrarse()"
    >
      <div class="px-4 pt-5.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <ng-content />
      </div>
    </dialog>
  `,
})
export class Hoja {
  /** El id del título, que va adentro: es el nombre de la hoja para el lector de pantalla. */
  readonly titulo = input.required<string>();
  /** El id del texto que la explica, si tiene. */
  readonly detalle = input<string | null>(null);
  /** Se cerró, de cualquier forma: con un botón, tocando afuera, con Escape o con el Atrás. */
  readonly cerrada = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly aLaVista = inject(HojaALaVista);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.aLaVista.olvidar(this));
  }

  abrir(): void {
    const dialogo = this.dialogo().nativeElement;
    if (!dialogo.open) dialogo.showModal();
    this.aLaVista.anotar(this);
  }

  estaAbierta(): boolean {
    return this.dialogo().nativeElement.open;
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  protected alTocar(evento: MouseEvent): void {
    if (evento.target === this.dialogo().nativeElement) this.cerrar();
  }

  /** El navegador avisa un instante después de cerrarla: si ya se volvió a abrir, ese aviso es viejo. */
  protected alCerrarse(): void {
    if (!this.dialogo().nativeElement.open) this.cerrada.emit();
  }
}

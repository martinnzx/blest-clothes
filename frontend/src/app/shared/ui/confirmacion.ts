import { Component, Service, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';

import { Boton } from './boton';
import { Hoja } from './hoja';

export interface Pregunta {
  /** La pregunta: "¿Salir del panel?". */
  titulo: string;
  /** Qué va a pasar si dice que sí. */
  detalle?: string;
  /** El texto del botón que confirma: "Salir". El otro siempre dice "Volver". */
  accion: string;
  /** En rojo: borra o anula algo. */
  peligro?: boolean;
}

/**
 * Pregunta antes de hacer algo, con una hoja del estilo de Blest en lugar de window.confirm (CA-36 del
 * rediseño visual). Devuelve una promesa: true solo si tocó el botón que confirma.
 *
 *   if (!(await this.confirmacion.preguntar({ titulo: '¿Borrar la foto?', accion: 'Borrar', peligro: true }))) return;
 *
 * A diferencia de window.confirm, no frena el código: mientras espera, los datos de la pantalla pueden cambiar.
 * La hoja la dibuja <app-confirmacion>, una sola vez, en el marco del panel.
 */
@Service()
export class Confirmacion {
  private readonly _pregunta = signal<Pregunta | null>(null);
  readonly pregunta = this._pregunta.asReadonly();
  private resolver?: (respuesta: boolean) => void;

  constructor() {
    // Al cambiar de pantalla (el Atrás del celular, la sesión que venció) la pregunta ya no tiene sentido. Si solo
    // se reemplazan los filtros en la URL, como al terminar de escribir en un buscador, se sigue en la misma
    const router = inject(Router);
    const sinFiltros = (url: string) => url.split(/[?#]/)[0];
    const soloFiltros = (url: string) =>
      router.currentNavigation()?.extras.replaceUrl === true &&
      sinFiltros(url) === sinFiltros(router.url);
    router.events
      .pipe(
        filter((evento) => evento instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe((evento) => {
        // El Atrás del celular cierra solo la hoja (atrasCierraHoja): para eso la tiene que encontrar abierta
        if (evento.navigationTrigger !== 'popstate' && !soloFiltros(evento.url))
          this.responder(false);
      });
    // Al terminar de cambiar de pantalla tampoco puede quedar abierta: con señal lenta, la otra tarda en descargarse
    // y mientras tanto se pudo preguntar algo en esta
    let pantalla = sinFiltros(router.url);
    router.events
      .pipe(
        filter((evento) => evento instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        const anterior = pantalla;
        pantalla = sinFiltros(router.url);
        if (pantalla !== anterior || router.currentNavigation()?.trigger === 'popstate')
          this.responder(false);
      });
  }

  preguntar(pregunta: Pregunta): Promise<boolean> {
    this.responder(false); // si había otra sin contestar, no queda colgada
    return new Promise((resolver) => {
      this.resolver = resolver;
      this._pregunta.set({ ...pregunta });
    });
  }

  /** La llama la hoja. Sin una pregunta abierta no hace nada. */
  responder(respuesta: boolean): void {
    const resolver = this.resolver;
    this.resolver = undefined;
    this._pregunta.set(null);
    resolver?.(respuesta);
  }
}

/** La hoja de Confirmacion: el título, el detalle y dos botones. */
@Component({
  selector: 'app-confirmacion',
  imports: [Boton, Hoja],
  template: `
    <app-hoja
      titulo="titulo-confirmacion"
      [detalle]="confirmacion.pregunta()?.detalle ? 'detalle-confirmacion' : null"
      (cerrada)="alCerrarse()"
    >
      @if (confirmacion.pregunta(); as pregunta) {
        <h2 id="titulo-confirmacion" class="text-[1.375rem] leading-7 font-semibold">
          {{ pregunta.titulo }}
        </h2>
        @if (pregunta.detalle; as detalle) {
          <p
            id="detalle-confirmacion"
            class="mt-2.5 text-[1.0625rem] leading-6.25 text-tinta-suave"
          >
            {{ detalle }}
          </p>
        }
        <div class="mt-5.5 flex gap-2.5">
          <button
            appBoton
            variante="secundario"
            ancho="completo"
            type="button"
            class="flex-1"
            (click)="confirmacion.responder(false)"
          >
            Volver
          </button>
          <button
            appBoton
            [variante]="pregunta.peligro ? 'peligro-lleno' : 'principal'"
            ancho="completo"
            type="button"
            class="flex-1"
            (click)="confirmacion.responder(true)"
          >
            {{ pregunta.accion }}
          </button>
        </div>
      }
    </app-hoja>
  `,
})
export class HojaConfirmacion {
  protected readonly confirmacion = inject(Confirmacion);
  private readonly hoja = viewChild.required(Hoja);
  /** La pregunta que muestra la hoja abierta. No es una signal: no se dibuja. */
  private enPantalla: Pregunta | null = null;

  constructor() {
    // Después de dibujar: showModal() pone el foco en el primer botón, y para eso tiene que existir.
    // Con cada pregunta se cierra y se abre de nuevo, así el foco arranca siempre en "Volver".
    afterRenderEffect(() => {
      const pregunta = this.confirmacion.pregunta();
      const hoja = this.hoja();
      hoja.cerrar();
      this.enPantalla = pregunta;
      if (pregunta) hoja.abrir();
    });
  }

  /**
   * Con Escape o tocando afuera, la respuesta es no. El aviso del navegador llega un instante después de
   * cerrar: si mientras tanto entró otra pregunta, no es para ella.
   */
  protected alCerrarse(): void {
    if (this.enPantalla === this.confirmacion.pregunta()) this.confirmacion.responder(false);
  }
}

import { Location } from '@angular/common';
import { DestroyRef, Directive, Service, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { filter, take } from 'rxjs';

import { HojaALaVista } from '../../../shared/ui/atras-cierra-hoja';

/**
 * Lo que la lista de prendas y la de ventas anotan en el historial al abrir una pantalla de adentro. Es el mismo
 * criterio que DESDE_UNA_TARJETA, en el catálogo.
 */
export const DESDE_LA_LISTA = { desdeLaLista: true } as const;

/**
 * Vuelve de una prenda o de una venta a su lista. Si se entró desde ella, es el Atrás del navegador: la lista sigue
 * con los mismos filtros. Si se entró por otro lado (el inicio del panel, un link), atrás no está la lista: se va a
 * ella, sin filtros.
 */
@Service()
export class VolverALista {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly hojas = inject(HojaALaVista);

  /** Para pasárselo a la pantalla que reemplaza a esta en el historial, como al crear una prenda. */
  estado(): typeof DESDE_LA_LISTA | undefined {
    const estado = this.location.getState() as Partial<typeof DESDE_LA_LISTA> | null;
    return estado?.desdeLaLista ? DESDE_LA_LISTA : undefined;
  }

  ir(ruta: string, opciones: { replaceUrl?: boolean } = {}): void {
    // Si no, este Atrás solo cerraría la hoja, como el del celular (atrasCierraHoja), y no volvería
    this.hojas.cerrar();
    if (this.estado()) this.location.back();
    else void this.router.navigateByUrl(ruta, opciones);
  }
}

/**
 * Un link para volver a la lista, en lugar de routerLink. Conserva su href, así se puede abrir en otra pestaña:
 *
 *   <a appBoton appVolverA="/admin/prendas">Volver a Prendas</a>
 */
@Directive({
  selector: 'a[appVolverA]',
  host: { '[attr.href]': 'appVolverA()', '(click)': 'volver($event)' },
})
export class VolverA {
  readonly appVolverA = input.required<string>();
  private readonly lista = inject(VolverALista);
  private readonly router = inject(Router);
  private readonly alSalir = inject(DestroyRef);
  private volviendo = false;

  protected volver(evento: MouseEvent): void {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    // Un doble toque iría dos pasos para atrás, y saldría también de la lista
    if (this.volviendo) return;
    this.volviendo = true;
    // Si no se pudo (se cortó la señal antes de descargar la lista), se puede volver a tocar
    this.router.events
      .pipe(filter(termino), take(1), takeUntilDestroyed(this.alSalir))
      .subscribe(() => (this.volviendo = false));
    this.lista.ir(this.appVolverA());
  }
}

/** El cambio de pantalla terminó, bien o mal. */
function termino(evento: unknown): boolean {
  return [NavigationEnd, NavigationCancel, NavigationError, NavigationSkipped].some(
    (tipo) => evento instanceof tipo,
  );
}

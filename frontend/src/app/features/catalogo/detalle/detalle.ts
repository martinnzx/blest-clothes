import { Location, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DOCUMENT,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';

import { idDeUrl } from '../../../shared/id-de-url';
import { formatearPrecio } from '../../../shared/precio';
import { AccionFija } from '../../../shared/ui/accion-fija';
import { Boton } from '../../../shared/ui/boton';
import { Chip } from '../../../shared/ui/chip';
import { Icono } from '../../../shared/ui/icono';
import { CatalogoApi, PrendaCatalogo } from '../catalogo-api';
import { DESDE_UNA_TARJETA } from '../catalogo-estado';
import { CirculoColor } from '../circulo-color';
import { linkWhatsApp, mensajePrenda } from '../whatsapp';
import { avisoDe, coloresDe, tallesDe } from './variantes';

type Estado = 'cargando' | 'listo' | 'no-disponible' | 'error';

/** Los px de diferencia que se perdonan al comparar: el navegador redondea. */
const MARGEN = 8;

function enElFinal(fila: HTMLElement): boolean {
  return fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - MARGEN;
}

/** De una foto a la siguiente, contando el espacio entre las dos. */
function anchoDeFoto(fila: HTMLElement): number {
  const [primera, segunda] = [...fila.children] as HTMLElement[];
  return segunda ? segunda.offsetLeft - primera.offsetLeft : 0;
}

/**
 * La primera foto que se ve entera. En el final de la fila es siempre la última: como se ve también un borde de la
 * anterior, la última nunca llega a quedar contra la izquierda.
 */
function fotoALaVista(fila: HTMLElement): number {
  const fotos = [...fila.children] as HTMLElement[];
  if (fotos.length < 2) return 0;
  if (enElFinal(fila)) return fila.scrollWidth > fila.clientWidth ? fotos.length - 1 : 0;
  const paso = anchoDeFoto(fila);
  return paso > 0 ? Math.round(fila.scrollLeft / paso) : 0;
}

/**
 * El detalle de una prenda (HU-003.4): las fotos en grande, el nombre, el precio y la descripción.
 * Su URL (/prendas/:id) se puede compartir (CA-23). Si la prenda ya no está, lo dice con palabras y
 * ofrece volver al catálogo, nunca un error técnico (CA-25).
 *
 * Las fotos se deslizan con el dedo gracias a CSS scroll-snap: una fila horizontal con scroll en la
 * que cada foto "encaja" en su lugar al soltar. Los puntitos muestran cuál se está viendo.
 */
@Component({
  selector: 'app-detalle',
  imports: [AccionFija, Boton, Chip, CirculoColor, Icono, NgTemplateOutlet, RouterLink],
  templateUrl: './detalle.html',
  host: { '(window:resize)': 'medirFotos()' },
})
export class Detalle {
  private readonly api = inject(CatalogoApi);
  private readonly titulo = inject(Title);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);

  protected readonly prenda = signal<PrendaCatalogo | null>(null);
  protected readonly estado = signal<Estado>('cargando');
  /** La foto que se está viendo (0 = la portada). */
  protected readonly fotoActual = signal(0);

  /** Si la fila de fotos está en una de sus puntas: ahí el botón de ese lado no tiene nada que mostrar. */
  protected readonly extremos = signal({ inicio: true, fin: true });
  private readonly fila = viewChild<ElementRef<HTMLElement>>('fila');

  // ---- Talle y color (HU-003.5): la lógica vive en variantes.ts ----
  protected readonly talleId = signal<number | null>(null);
  protected readonly colorId = signal<number | null>(null);
  private readonly variantes = computed(() => this.prenda()?.variantes ?? []);
  protected readonly talles = computed(() => tallesDe(this.variantes(), this.colorId()));
  protected readonly colores = computed(() => coloresDe(this.variantes(), this.talleId()));
  /** "Última unidad…", "Últimas unidades…" o null (CA-20). */
  protected readonly aviso = computed(() =>
    avisoDe(this.variantes(), this.talleId(), this.colorId()),
  );
  protected readonly talleElegido = computed(
    () => this.talles().find((t) => t.id === this.talleId())?.nombre ?? null,
  );
  protected readonly colorElegido = computed(
    () => this.colores().find((c) => c.id === this.colorId())?.nombre ?? null,
  );
  protected readonly enlaceWhatsApp = computed(() => {
    const prenda = this.prenda();
    if (!prenda) return '';
    return linkWhatsApp(
      mensajePrenda({
        nombre: prenda.nombre,
        precio: prenda.precio,
        sinStock: prenda.sinStock,
        url: `${this.document.location.origin}/prendas/${prenda.id}`,
        talle: this.talleElegido(),
        color: this.colorElegido(),
      }),
    );
  });
  private readonly recargas = signal(0);
  protected readonly formatearPrecio = formatearPrecio;

  constructor() {
    // El id de la URL, y otra vez el mismo cada vez que se toca "Reintentar"
    combineLatest([this.route.paramMap, toObservable(this.recargas)])
      .pipe(
        map(([params]) => idDeUrl(params.get('id'))),
        tap(() => {
          this.estado.set('cargando');
          this.fotoActual.set(0);
          this.talleId.set(null);
          this.colorId.set(null);
        }),
        switchMap((id) =>
          // Un link mal copiado ("/prendas/12abc") no se le pregunta al backend: no existe (CA-25)
          id === null
            ? of<Estado>('no-disponible')
            : this.api.detalle(id).pipe(
                map((prenda): PrendaCatalogo | Estado => prenda),
                catchError((error: unknown) =>
                  of<Estado>(
                    error instanceof HttpErrorResponse && error.status === 404
                      ? 'no-disponible'
                      : 'error',
                  ),
                ),
              ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => {
        if (typeof resultado === 'string') {
          this.estado.set(resultado);
          return;
        }
        this.prenda.set(resultado);
        this.titulo.setTitle(`${resultado.nombre} · Blest Clothes`);
        this.estado.set('listo');
      });

    // Apenas se dibujan las fotos ya se sabe si entran todas
    afterRenderEffect(() => {
      if (this.fila()) this.medirFotos();
    });
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  /**
   * ¿Tocó la prenda en el inicio o en el catálogo? Entonces "Volver" es el Atrás del navegador, que vuelve a esa
   * pantalla con los mismos filtros y el mismo scroll (CA-27 del rediseño visual). Si entró directo por un link
   * compartido, atrás no hay nada de Blest: la flecha lleva al catálogo.
   */
  protected readonly vinoDeAdentro =
    (this.location.getState() as Partial<typeof DESDE_UNA_TARJETA> | null)?.desdeUnaTarjeta ===
    true;

  // Van con left-5 o right-5. Ocultos en el celular, donde se desliza con el dedo
  protected readonly clasesPasar =
    'absolute top-1/2 hidden size-13 -translate-y-1/2 items-center justify-center rounded-full bg-fondo text-tinta transition-opacity disabled:opacity-0 lg:flex';
  protected readonly clasesFlecha =
    'absolute top-3 left-3 flex size-11 items-center justify-center rounded-full bg-fondo text-tinta';

  protected volver(): void {
    this.location.back();
  }

  /** Tocar el elegido lo suelta; los tachados no se pueden tocar (están deshabilitados). */
  protected elegirTalle(id: number): void {
    this.talleId.update((actual) => (actual === id ? null : id));
  }

  protected elegirColor(id: number): void {
    this.colorId.update((actual) => (actual === id ? null : id));
  }

  /** Al deslizar, o si cambia el ancho: qué foto quedó a la vista y si hay más para cada lado. */
  protected medirFotos(): void {
    const fila = this.fila()?.nativeElement;
    if (!fila) return;
    this.fotoActual.set(fotoALaVista(fila));
    this.extremos.set({ inicio: fila.scrollLeft < MARGEN, fin: enElFinal(fila) });
  }

  /** Los botones de la computadora (CA-30): una foto para cada lado. */
  protected pasarFotos(hacia: 1 | -1): void {
    const fila = this.fila()?.nativeElement;
    if (fila) fila.scrollLeft += hacia * anchoDeFoto(fila);
  }
}

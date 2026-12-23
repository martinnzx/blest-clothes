import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';

import { formatearPrecio } from '../../../shared/precio';
import { Boton } from '../../../shared/ui/boton';
import { Chip } from '../../../shared/ui/chip';
import { CatalogoApi, PrendaCatalogo } from '../catalogo-api';
import { CatalogoEstado } from '../catalogo-estado';
import { CirculoColor } from '../circulo-color';
import { idDeUrl } from '../filtros-url';
import { linkWhatsApp, mensajePrenda } from '../whatsapp';
import { avisoDe, coloresDe, tallesDe } from './variantes';

type Estado = 'cargando' | 'listo' | 'no-disponible' | 'error';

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
  imports: [Boton, Chip, CirculoColor, RouterLink],
  templateUrl: './detalle.html',
  host: { class: 'mx-auto block max-w-5xl px-4 pt-3 pb-8' },
})
export class Detalle {
  private readonly api = inject(CatalogoApi);
  private readonly titulo = inject(Title);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly memoria = inject(CatalogoEstado);
  private readonly document = inject(DOCUMENT);

  protected readonly prenda = signal<PrendaCatalogo | null>(null);
  protected readonly estado = signal<Estado>('cargando');
  /** La foto que se está viendo (0 = la portada). */
  protected readonly fotoActual = signal(0);

  // ---- Talle y color (HU-003.5): la lógica vive en variantes.ts ----
  protected readonly talleId = signal<number | null>(null);
  protected readonly colorId = signal<number | null>(null);
  private readonly variantes = computed(() => this.prenda()?.variantes ?? []);
  protected readonly talles = computed(() => tallesDe(this.variantes(), this.colorId()));
  protected readonly colores = computed(() => coloresDe(this.variantes(), this.talleId()));
  /** "¡Última unidad!", "¡Últimas unidades!" o null (CA-20). */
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
  }

  protected reintentar(): void {
    this.recargas.update((n) => n + 1);
  }

  /**
   * ¿La clienta llegó desde la grilla? Entonces "Volver" es el Atrás del navegador, que vuelve con
   * los mismos filtros, las mismas prendas y el mismo scroll (CA-15). Si entró directo por un link
   * compartido, no hay grilla atrás: el enlace lleva al catálogo.
   */
  protected readonly vinoDeLaGrilla = this.memoria.vinoDeLaGrilla();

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

  /** Al deslizar: qué foto quedó a la vista (cada una ocupa todo el ancho de la fila). */
  protected alDeslizar(evento: Event): void {
    const fila = evento.target as HTMLElement;
    if (fila.clientWidth > 0) {
      this.fotoActual.set(Math.round(fila.scrollLeft / fila.clientWidth));
    }
  }
}

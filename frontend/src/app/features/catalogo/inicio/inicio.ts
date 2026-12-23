import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Boton } from '../../../shared/ui/boton';
import { CatalogoApi, CategoriaInicio } from '../catalogo-api';
import { CatalogoEstado } from '../catalogo-estado';
import { Tarjeta } from '../grilla/tarjeta';
import { PORTADA } from '../portada';

const CATEGORIAS_A_LA_VISTA = 4;

/**
 * El inicio del catálogo (HU-2 del rediseño visual): la portada, hasta cuatro categorías con foto y las recién
 * llegadas.
 *
 * La portada no depende del backend: se ve apenas se entra y funciona aunque lo demás falle (CA-7, CA-12). Los datos
 * quedan en CatalogoEstado: al volver de una prenda se muestran en el acto, así el navegador puede devolver el
 * scroll, y se actualizan por atrás. Si esa actualización falla, quedan los que había.
 */
@Component({
  selector: 'app-inicio',
  imports: [Boton, RouterLink, Tarjeta],
  templateUrl: './inicio.html',
})
export class Inicio {
  private readonly api = inject(CatalogoApi);
  private readonly memoria = inject(CatalogoEstado);
  private readonly alSalir = inject(DestroyRef);

  protected readonly portada = PORTADA;
  protected readonly datos = signal(this.memoria.inicio());
  protected readonly fallo = signal(false);

  protected readonly categorias = computed<CategoriaInicio[]>(
    () => this.datos()?.categorias.slice(0, CATEGORIAS_A_LA_VISTA) ?? [],
  );
  protected readonly recienLlegadas = computed(() => this.datos()?.recienLlegadas ?? []);

  /** La categoría de la portada, buscada entre todas y no solo entre las cuatro que se ven. */
  private readonly categoriaDePortada = computed(() =>
    this.datos()?.categorias.find((c) => mismoNombre(c.nombre, PORTADA.categoria)),
  );
  protected readonly filtroDePortada = computed(() => {
    const categoria = this.categoriaDePortada();
    return categoria ? { categoriaId: categoria.id } : null;
  });
  /** Si se sabe que la categoría no está (o no se pudo saber), el link no promete lo que no va a mostrar (CA-8). */
  protected readonly textoDePortada = computed(() =>
    this.categoriaDePortada() || (!this.datos() && !this.fallo())
      ? PORTADA.enlace
      : 'Ver el catálogo',
  );

  private readonly fila = viewChild<ElementRef<HTMLElement>>('fila');

  constructor() {
    this.cargar();
    // Al volver, la fila de recién llegadas queda donde estaba (CA-27)
    afterNextRender(() => {
      const fila = this.fila()?.nativeElement;
      if (fila) fila.scrollLeft = this.memoria.recienLlegadasEn;
    });
  }

  protected cargar(): void {
    this.fallo.set(false);
    this.api
      .inicio()
      .pipe(takeUntilDestroyed(this.alSalir))
      .subscribe({
        next: (datos) => {
          this.datos.set(datos);
          this.memoria.guardarInicio(datos);
        },
        error: () => this.fallo.set(true),
      });
  }

  protected alDeslizar(evento: Event): void {
    this.memoria.recienLlegadasEn = (evento.target as HTMLElement).scrollLeft;
  }
}

function mismoNombre(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

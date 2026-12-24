import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { mensajeDeError } from '../../../../../core/api/errores';
import { Boton } from '../../../../../shared/ui/boton';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../../shared/ui/confirmacion';
import { Icono } from '../../../../../shared/ui/icono';
import { Foto, PrendaDetalle, PrendasApi } from '../../prendas-api';
import { AchicarImagen, NO_SE_PUDO_LEER } from './achicar-imagen';

/** Máximo de fotos por prenda (RN-7). El backend también lo controla. */
export const MAX_FOTOS = 8;

/**
 * Las fotos de una prenda (HU-002.6): agregar desde la cámara o la galería, reordenar con flechas
 * (la primera es la portada) y borrar. Igual que las variantes, recibe la prenda y avisa los cambios.
 */
@Component({
  selector: 'app-fotos',
  imports: [Boton, Icono],
  templateUrl: './fotos.html',
})
export class Fotos {
  private readonly api = inject(PrendasApi);
  private readonly achicador = inject(AchicarImagen);
  private readonly avisos = inject(Avisos);
  private readonly confirmacion = inject(Confirmacion);
  private readonly inyector = inject(Injector);
  protected readonly MAX_FOTOS = MAX_FOTOS;

  readonly prenda = input.required<PrendaDetalle>();
  readonly cambio = output<PrendaDetalle>();

  private readonly fila = viewChild<ElementRef<HTMLElement>>('fila');
  protected readonly puedeAgregar = computed(() => this.prenda().fotos.length < MAX_FOTOS);
  protected readonly subiendo = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly error = signal<string | null>(null);

  /** La dueña eligió una foto (o la sacó con la cámara): se achica y se sube (CA-17). */
  protected async elegirArchivo(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = ''; // así se puede volver a elegir la misma foto si falló
    if (!archivo) return;

    this.error.set(null);
    this.subiendo.set(true);
    let jpeg: Blob;
    try {
      jpeg = await this.achicador.achicar(archivo);
    } catch {
      this.subiendo.set(false);
      this.error.set(NO_SE_PUDO_LEER);
      return;
    }
    this.api.subirFoto(this.prenda().id, jpeg).subscribe({
      next: (foto) => {
        this.subiendo.set(false);
        this.avisar([...this.prenda().fotos, foto], 'Foto subida');
        // Queda última, fuera de la vista: se corre la fila hasta ella
        afterNextRender(
          () => {
            const fila = this.fila()?.nativeElement;
            if (fila) fila.scrollLeft = fila.scrollWidth;
          },
          { injector: this.inyector },
        );
      },
      error: (e: unknown) => {
        this.subiendo.set(false);
        // 400 (no es una imagen), 409 (ya tiene 8) o 413 (muy pesada): el mensaje viene del backend (CA-18, CA-19)
        this.error.set(mensajeDeError(e));
      },
    });
  }

  /** Mueve una foto un lugar antes (-1) o después (+1) y guarda el orden (CA-20). */
  protected mover(indice: number, direccion: -1 | 1): void {
    const fotos = [...this.prenda().fotos];
    const destino = indice + direccion;
    if (destino < 0 || destino >= fotos.length) return;
    [fotos[indice], fotos[destino]] = [fotos[destino], fotos[indice]];

    this.error.set(null);
    this.ocupado.set(true);
    this.api
      .ordenarFotos(
        this.prenda().id,
        fotos.map((f) => f.id),
      )
      .subscribe({
        next: (ordenadas) => {
          this.ocupado.set(false);
          this.avisar(ordenadas, 'Orden guardado');
        },
        error: (e: unknown) => {
          this.ocupado.set(false);
          this.error.set(mensajeDeError(e));
        },
      });
  }

  /** Borra después de confirmar (CA-21). La última foto de una prenda activa no se borra (CA-25). */
  protected async borrar(foto: Foto, numero: number): Promise<void> {
    const si = await this.confirmacion.preguntar({
      titulo: `¿Borrar la foto ${numero}?`,
      accion: 'Borrar',
      peligro: true,
    });
    if (!si) return;

    this.error.set(null);
    this.ocupado.set(true);
    this.api.borrarFoto(this.prenda().id, foto.id).subscribe({
      next: () => {
        this.ocupado.set(false);
        // El backend renumera las que quedan; acá se hace lo mismo para no tener que volver a pedirlas
        const quedan = this.prenda().fotos.filter((f) => f.id !== foto.id);
        this.avisar(
          quedan.map((f, i) => ({ ...f, orden: i + 1 })),
          'Foto borrada',
        );
      },
      error: (e: unknown) => {
        this.ocupado.set(false);
        this.error.set(mensajeDeError(e));
      },
    });
  }

  private avisar(fotos: Foto[], mensaje: string): void {
    this.avisos.mostrar(mensaje); // sin esto no se nota que el cambio ya quedó guardado
    this.cambio.emit({ ...this.prenda(), fotos });
  }
}

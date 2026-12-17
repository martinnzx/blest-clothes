import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { erroresPorCampo, mensajeDeError } from '../../../../core/api/errores';
import { Categoria, ListasApi } from '../../listas/listas-api';
import { DatosPrenda, PrendaDetalle, PrendasApi } from '../prendas-api';
import { Fotos } from './fotos/fotos';
import { Variantes } from './variantes/variantes';

type Campo = 'nombre' | 'descripcion' | 'precio' | 'categoriaId';

/** Precio: un entero mayor que 0. Acepta el punto de miles ("18.000"), que es como se escribe acá. */
function precioValido(control: AbstractControl<string>): ValidationErrors | null {
  const valor = control.value.replace(/\./g, '').trim();
  return valor === '' || /^[1-9]\d{0,8}$/.test(valor) ? null : { precio: true };
}

/**
 * Crear (/admin/prendas/nueva) o editar (/admin/prendas/:id) una prenda (HU-002.4).
 * Es el mismo componente: si la ruta trae id, edita; si no, crea.
 *
 * Al crear, la prenda nace inactiva y se pasa a su pantalla de edición, donde aparecen las
 * secciones de variantes y fotos (CA-9). Los errores se marcan en cada campo, los detecte el
 * formulario o el backend (CA-10).
 */
@Component({
  selector: 'app-editar-prenda',
  imports: [ReactiveFormsModule, RouterLink, Variantes, Fotos],
  templateUrl: './editar.html',
})
export class Editar {
  private readonly api = inject(PrendasApi);
  private readonly router = inject(Router);

  /** El id de la ruta, o null en /admin/prendas/nueva. */
  protected readonly id: number | null = (() => {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id');
    return id === null ? null : Number(id);
  })();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', Validators.maxLength(2000)],
    // Texto (no number): así se puede escribir "18.000" y el input no hace cosas raras con los puntos.
    precio: ['', [Validators.required, precioValido]],
    categoriaId: [null as number | null, Validators.required],
  });

  /** La prenda tal como está guardada; null al crear o mientras carga. */
  protected readonly prenda = signal<PrendaDetalle | null>(null);
  protected readonly estado = signal<'cargando' | 'listo' | 'no-existe' | 'error'>(this.id === null ? 'listo' : 'cargando');
  protected readonly categorias = signal<Categoria[]>([]);

  protected readonly intentoEnviar = signal(false);
  protected readonly guardando = signal(false);
  protected readonly guardado = signal(false);
  /** Error general del formulario (por ejemplo, la categoría ya no existe). */
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(ListasApi)
      .categorias()
      .subscribe({ next: (lista) => this.categorias.set(lista) });
    this.cargar();
  }

  protected cargar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.api.detalle(this.id).subscribe({
      next: (prenda) => {
        this.mostrar(prenda);
        this.estado.set('listo');
      },
      error: (e: unknown) =>
        this.estado.set(e instanceof HttpErrorResponse && e.status === 404 ? 'no-existe' : 'error'),
    });
  }

  /** Las secciones de abajo (variantes, fotos, activa) avisan cuando cambian la prenda. */
  protected actualizar(prenda: PrendaDetalle): void {
    this.prenda.set(prenda);
  }

  protected mostrarError(campo: Campo): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected mensajeDeError(campo: Campo): string {
    const errores = this.form.controls[campo].errors ?? {};
    if (errores['backend']) return errores['backend'];
    if (errores['required']) {
      return { nombre: 'El nombre es obligatorio', descripcion: '', precio: 'El precio es obligatorio', categoriaId: 'Elegí una categoría' }[campo];
    }
    if (errores['maxlength']) {
      return `Puede tener hasta ${errores['maxlength'].requiredLength} caracteres`;
    }
    if (errores['precio']) return 'El precio tiene que ser un número entero mayor que 0';
    return '';
  }

  protected guardar(): void {
    this.intentoEnviar.set(true);
    this.guardado.set(false);
    this.error.set(null);
    if (this.form.invalid) {
      return; // CA-10: el formulario marca los campos y no se manda nada
    }

    const valores = this.form.getRawValue();
    const datos: DatosPrenda = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim() || null,
      precio: Number(valores.precio.replace(/\./g, '')),
      categoriaId: valores.categoriaId!,
    };
    this.guardando.set(true);
    const pedido = this.id === null ? this.api.crear(datos) : this.api.editar(this.id, datos);
    pedido.subscribe({
      next: (prenda) => {
        this.guardando.set(false);
        if (this.id === null) {
          // CA-9: a la pantalla de edición, para cargarle variantes y fotos. replaceUrl: el "atrás"
          // del celular no vuelve al formulario vacío de "nueva".
          this.router.navigate(['/admin/prendas', prenda.id], { replaceUrl: true });
        } else {
          this.mostrar(prenda); // CA-11
          this.guardado.set(true);
        }
      },
      error: (e: unknown) => {
        this.guardando.set(false);
        const campos = erroresPorCampo(e);
        for (const [campo, mensaje] of Object.entries(campos)) {
          this.form.get(campo)?.setErrors({ backend: mensaje }); // CA-10: el error del backend, en su campo
        }
        if (Object.keys(campos).length === 0) {
          this.error.set(mensajeDeError(e));
        }
      },
    });
  }

  private mostrar(prenda: PrendaDetalle): void {
    this.prenda.set(prenda);
    this.form.setValue({
      nombre: prenda.nombre,
      descripcion: prenda.descripcion ?? '',
      precio: String(prenda.precio),
      categoriaId: prenda.categoria.id,
    });
  }
}

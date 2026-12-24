import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { erroresPorCampo, mensajeDeError } from '../../../../core/api/errores';
import { formatearPrecio } from '../../../../shared/precio';
import { Avisos } from '../../../../shared/ui/aviso';
import { VolverA, VolverALista } from '../../layout/volver-a-lista';
import { Categoria, ListasApi } from '../../listas/listas-api';
import { DatosPrenda, PrendaDetalle, PrendasApi } from '../prendas-api';
import { AccionFija } from '../../../../shared/ui/accion-fija';
import { Boton } from '../../../../shared/ui/boton';
import { Campo } from '../../../../shared/ui/campo';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { Entrada } from '../../../../shared/ui/entrada';
import { Fallo } from '../../../../shared/ui/fallo';
import { Pesos } from '../../../../shared/ui/pesos';
import { Titulo } from '../../../../shared/ui/titulo';
import { Fotos } from './fotos/fotos';
import { Variantes } from './variantes/variantes';

type NombreCampo = 'nombre' | 'descripcion' | 'precio' | 'categoriaId';

/**
 * Un precio válido: un entero mayor que 0, escrito sin puntos ("18000") o con el punto de miles en su
 * lugar ("18.000", "1.500.000"). Cualquier otro punto es un decimal ("1500.50", "18.5") y se rechaza:
 * si se borraran los puntos sin mirar, "1500.50" se guardaría como $150.050 (hallazgo del code review).
 * Hasta 9 cifras, igual que el backend.
 */
const PRECIO_VALIDO = /^(?:[1-9]\d{0,8}|[1-9]\d{0,2}(?:\.\d{3}){1,2})$/;

/** Precio: un entero mayor que 0 (CA-10). */
function precioValido(control: AbstractControl<string>): ValidationErrors | null {
  const valor = control.value.trim();
  return valor === '' || PRECIO_VALIDO.test(valor) ? null : { precio: true };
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
  imports: [
    ReactiveFormsModule,
    Variantes,
    Fotos,
    AccionFija,
    Boton,
    Campo,
    Entrada,
    Fallo,
    Pesos,
    Titulo,
    VolverA,
  ],
  templateUrl: './editar.html',
})
export class Editar {
  private readonly api = inject(PrendasApi);
  private readonly listasApi = inject(ListasApi);
  private readonly router = inject(Router);
  private readonly volverALista = inject(VolverALista);
  private readonly avisos = inject(Avisos);
  private readonly confirmacion = inject(Confirmacion);
  private destruida = false;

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
  protected readonly estado = signal<'cargando' | 'listo' | 'no-existe' | 'error'>(
    this.id === null ? 'listo' : 'cargando',
  );
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cargandoCategorias = signal(true);
  protected readonly errorCategorias = signal(false);

  protected readonly intentoEnviar = signal(false);
  protected readonly guardando = signal(false);
  /** Error general del formulario (por ejemplo, la categoría ya no existe). */
  protected readonly error = signal<string | null>(null);

  private readonly pantalla = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stock = viewChild(Variantes);
  private readonly errorGeneral = viewChild<ElementRef<HTMLElement>>('errorGeneral');

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destruida = true));
    this.cargarCategorias();
    this.cargar();
    // Con el botón fijo abajo, el error puede quedar fuera de la vista
    afterRenderEffect(() => {
      this.errorGeneral()?.nativeElement.scrollIntoView?.({ block: 'center' });
    });
  }

  protected cargarCategorias(): void {
    this.cargandoCategorias.set(true);
    this.errorCategorias.set(false);
    this.listasApi.categorias().subscribe({
      next: (lista) => {
        this.cargandoCategorias.set(false);
        this.categorias.set(lista);
      },
      error: () => {
        this.cargandoCategorias.set(false);
        this.errorCategorias.set(true);
      },
    });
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

  protected precio(prenda: PrendaDetalle): string {
    return formatearPrecio(prenda.precio);
  }

  /** El stock y las fotos avisan cuando cambian. Cada uno solo su parte: así no pisa lo que cambió el otro. */
  protected actualizar(cambio: Partial<Pick<PrendaDetalle, 'variantes' | 'fotos'>>): void {
    this.prenda.update((prenda) => prenda && { ...prenda, ...cambio });
    this.errorActiva.set(null); // quizás ya tiene lo que le faltaba para activarla
  }

  // ---- Activar y borrar (HU-002.7 y HU-002.8) ----

  protected readonly cambiandoActiva = signal(false);
  /** Lo que le falta para activarla (CA-24), u otro error al cambiar el estado. */
  protected readonly errorActiva = signal<string | null>(null);
  protected readonly borrando = signal(false);
  protected readonly errorBorrar = signal<string | null>(null);

  /** El interruptor: activa o desactiva. Si le falta algo, el backend dice qué (CA-23, CA-24, CA-26). */
  protected cambiarActiva(): void {
    const prenda = this.prenda();
    if (!prenda) return;
    this.errorActiva.set(null);
    this.cambiandoActiva.set(true);
    this.api.cambiarActiva(prenda.id, !prenda.activa).subscribe({
      next: (actualizada) => {
        this.cambiandoActiva.set(false);
        // Solo el estado: no se pisa el formulario, ni variantes o fotos que hayan cambiado mientras tanto
        this.prenda.update(
          (actual) =>
            actual && {
              ...actual,
              activa: actualizada.activa,
              actualizadoEn: actualizada.actualizadoEn,
            },
        );
        this.avisos.mostrar(actualizada.activa ? 'Prenda activada' : 'Prenda desactivada');
      },
      error: (e: unknown) => {
        this.cambiandoActiva.set(false);
        this.errorActiva.set(mensajeDeError(e));
      },
    });
  }

  /** Borra para siempre, después de confirmar, y vuelve al listado (CA-27). Solo se ofrece si está inactiva. */
  protected async borrar(): Promise<void> {
    const si = await this.confirmacion.preguntar({
      titulo: `¿Borrar "${this.prenda()?.nombre}"?`,
      detalle: 'Se borra para siempre, con su stock y sus fotos.',
      accion: 'Borrar',
      peligro: true,
    });
    const prenda = this.prenda();
    if (!si || !prenda || prenda.activa) return;
    this.errorBorrar.set(null);
    this.borrando.set(true);
    this.stock()?.esperar(); // que no salga un guardado de stock de una prenda que se está borrando
    this.api.borrar(prenda.id).subscribe({
      next: () => {
        this.stock()?.olvidar();
        if (this.seEstaYendo()) this.avisos.mostrar('Prenda borrada');
        else this.volverALista.ir('/admin/prendas', { replaceUrl: true });
      },
      error: (e: unknown) => {
        this.borrando.set(false);
        this.errorBorrar.set(mensajeDeError(e));
      },
    });
  }

  protected mostrarError(campo: NombreCampo): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected mensajeDeError(campo: NombreCampo): string {
    const errores = this.form.controls[campo].errors ?? {};
    if (errores['backend']) return errores['backend'];
    if (errores['required']) {
      return {
        nombre: 'El nombre es obligatorio',
        descripcion: '',
        precio: 'El precio es obligatorio',
        categoriaId: 'Elegí una categoría',
      }[campo];
    }
    if (errores['maxlength']) {
      return `Puede tener hasta ${errores['maxlength'].requiredLength} caracteres`;
    }
    if (errores['precio']) return 'El precio tiene que ser un número entero mayor que 0';
    return '';
  }

  protected guardar(): void {
    if (this.guardando()) return; // el Enter también envía el formulario
    this.intentoEnviar.set(true);
    this.error.set(null);
    if (this.form.invalid) {
      // CA-10: el formulario marca los campos y no se manda nada. El foco va al primero que hay que corregir, que
      // con el botón fijo abajo puede estar fuera de la vista.
      this.pantalla.querySelector<HTMLElement>('[formControlName].ng-invalid')?.focus();
      return;
    }

    const valores = this.form.getRawValue();
    const datos: DatosPrenda = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim() || null,
      precio: Number(valores.precio.trim().replace(/\./g, '')), // ya validado: los puntos son de miles
      categoriaId: valores.categoriaId!,
    };
    this.guardando.set(true);
    const pedido = this.id === null ? this.api.crear(datos) : this.api.editar(this.id, datos);
    pedido.subscribe({
      next: (prenda) => {
        this.guardando.set(false);
        if (this.id === null && this.seEstaYendo()) {
          this.avisos.mostrar('Prenda creada');
        } else if (this.id === null) {
          // CA-9: a la pantalla de edición, para cargarle variantes y fotos. replaceUrl: el "atrás"
          // del celular no vuelve al formulario vacío de "nueva".
          this.router.navigate(['/admin/prendas', prenda.id], {
            replaceUrl: true,
            state: this.volverALista.estado(),
          });
        } else {
          this.mostrarDatos(prenda); // CA-11
          this.avisos.mostrar('Datos guardados');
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

  /**
   * true si ya salió de la pantalla o está saliendo (la otra puede tardar en descargarse). Lo que termina después no
   * la mueve de donde está: puede estar cargando una venta, y la perdería.
   */
  private seEstaYendo(): boolean {
    return this.destruida || this.router.currentNavigation() !== null;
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

  /**
   * Después de "Guardar datos": actualiza solo los datos (nombre, descripción, precio, categoría).
   * Las variantes y las fotos se quedan como están en pantalla: si mientras viajaba el pedido se agregó
   * una variante, la respuesta del PUT puede ser más vieja y la haría desaparecer (hallazgo del code review).
   */
  private mostrarDatos(guardada: PrendaDetalle): void {
    this.mostrar({
      ...guardada,
      activa: this.prenda()?.activa ?? guardada.activa,
      variantes: this.prenda()?.variantes ?? guardada.variantes,
      fotos: this.prenda()?.fotos ?? guardada.fotos,
    });
  }
}

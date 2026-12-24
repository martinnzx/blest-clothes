import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Boton } from '../../../../shared/ui/boton';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { Entrada } from '../../../../shared/ui/entrada';
import { Fallo } from '../../../../shared/ui/fallo';
import { FilaDePestanas } from '../../../../shared/ui/fila-de-pestanas';
import { Icono } from '../../../../shared/ui/icono';
import { Muestra } from '../../../../shared/ui/muestra';
import { Pestana } from '../../../../shared/ui/pestana';
import { Titulo } from '../../../../shared/ui/titulo';
import { erroresPorCampo, mensajeDeError } from '../../../../core/api/errores';
import { ListasApi } from '../listas-api';
import { ConfigLista, Elemento, LISTAS, TipoLista, configDe } from './config';

/**
 * "Listas": Categorías, Talles y Colores, una pestaña cada una (HU-002.1 a HU-002.3).
 * Es el mismo componente para las tres: la ruta dice cuál (data.tipo) y config.ts dice qué cambia.
 *
 * Cada acción se guarda en el momento. Si el backend la rechaza (nombre repetido, algo en uso),
 * el mensaje aparece en el lugar donde se tocó: arriba si fue al agregar, en la fila si fue al editar o borrar.
 */
@Component({
  selector: 'app-lista-editable',
  imports: [RouterLink, Boton, Entrada, Fallo, FilaDePestanas, Icono, Muestra, Pestana, Titulo],
  templateUrl: './lista-editable.html',
})
export class ListaEditable {
  private readonly confirmacion = inject(Confirmacion);
  protected readonly listas = LISTAS;
  protected readonly tipo = inject(ActivatedRoute).snapshot.data['tipo'] as TipoLista;
  protected readonly config: ConfigLista = configDe(this.tipo, inject(ListasApi));

  protected readonly elementos = signal<Elemento[]>([]);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  /** Un mensaje arriba de la lista (por ejemplo, si el orden de los talles no se pudo guardar). */
  protected readonly aviso = signal<string | null>(null);
  /** true mientras viaja un pedido: los botones se deshabilitan para no mandar dos veces lo mismo. */
  protected readonly ocupado = signal(false);

  // ---- Agregar ----
  protected readonly nuevoNombre = signal('');
  protected readonly nuevoHex = signal('#000000');
  /** Errores del formulario de agregar: por campo ("nombre", "hex") o general ("_"). */
  protected readonly erroresNuevo = signal<Record<string, string>>({});

  // ---- Editar una fila ----
  protected readonly editandoId = signal<number | null>(null);
  protected readonly editNombre = signal('');
  protected readonly editHex = signal('#000000');
  /** El error de cada fila, por id. */
  protected readonly erroresFila = signal<Record<number, string>>({});

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.config.listar().subscribe({
      next: (lista) => {
        this.elementos.set(lista);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected agregar(evento: Event): void {
    evento.preventDefault(); // el submit del <form> no tiene que recargar la página
    if (this.ocupado()) return; // el Enter también lo manda
    const nombre = this.nuevoNombre().trim();
    if (!nombre) {
      this.erroresNuevo.set({ nombre: 'El nombre es obligatorio' });
      return;
    }
    this.erroresNuevo.set({});
    this.ocupado.set(true);
    this.config.crear(nombre, this.nuevoHex().toUpperCase()).subscribe({
      next: (creado) => {
        this.elementos.update((lista) => this.ordenada([...lista, creado]));
        this.nuevoNombre.set('');
        this.ocupado.set(false);
      },
      error: (e: unknown) => {
        const campos = erroresPorCampo(e);
        this.erroresNuevo.set(Object.keys(campos).length > 0 ? campos : { _: mensajeDeError(e) });
        this.ocupado.set(false);
      },
    });
  }

  protected empezarEdicion(elemento: Elemento): void {
    this.editandoId.set(elemento.id);
    this.editNombre.set(elemento.nombre);
    // <input type="color"> solo acepta minúsculas
    this.editHex.set((elemento.hex ?? '#000000').toLowerCase());
    this.limpiarErrorFila(elemento.id);
  }

  protected cancelarEdicion(): void {
    const id = this.editandoId();
    this.editandoId.set(null);
    if (id !== null) this.limpiarErrorFila(id);
  }

  protected guardarEdicion(evento: Event, elemento: Elemento): void {
    evento.preventDefault();
    if (this.ocupado()) return;
    const nombre = this.editNombre().trim();
    if (!nombre) {
      this.errorFila(elemento.id, 'El nombre es obligatorio');
      return;
    }
    this.ocupado.set(true);
    this.config.editar(elemento.id, nombre, this.editHex().toUpperCase()).subscribe({
      next: (editado) => {
        this.elementos.update((lista) =>
          this.ordenada(lista.map((x) => (x.id === editado.id ? editado : x))),
        );
        this.editandoId.set(null);
        this.limpiarErrorFila(elemento.id);
        this.ocupado.set(false);
      },
      error: (e: unknown) => {
        const campos = erroresPorCampo(e);
        this.errorFila(elemento.id, campos['nombre'] ?? campos['hex'] ?? mensajeDeError(e));
        this.ocupado.set(false);
      },
    });
  }

  /**
   * Si está en uso, dice cuántas prendas o variantes lo usan, sin preguntar (CA-54 del rediseño visual). Si no, borra
   * después de confirmar. El backend también lo controla: puede haber empezado a usarse mientras tanto.
   */
  protected async borrar(elemento: Elemento): Promise<void> {
    if (elemento.usos > 0) {
      this.errorFila(elemento.id, `No se puede borrar: ${this.config.enUso(elemento.usos)}.`);
      return;
    }
    this.limpiarErrorFila(elemento.id);
    const si = await this.confirmacion.preguntar({
      titulo: `¿Borrar ${this.config.singular} "${elemento.nombre}"?`,
      detalle: 'No está en uso.',
      accion: 'Borrar',
      peligro: true,
    });
    if (!si || this.ocupado()) return;
    this.ocupado.set(true);
    this.config.borrar(elemento.id).subscribe({
      next: () => {
        this.elementos.update((lista) => lista.filter((x) => x.id !== elemento.id));
        this.ocupado.set(false);
      },
      error: (e: unknown) => {
        this.errorFila(elemento.id, mensajeDeError(e));
        this.ocupado.set(false);
      },
    });
  }

  /** Sube (-1) o baja (+1) un talle y guarda el orden nuevo (CA-6). */
  protected mover(indice: number, direccion: -1 | 1): void {
    const ordenar = this.config.ordenar;
    const destino = indice + direccion;
    const lista = [...this.elementos()];
    if (!ordenar || destino < 0 || destino >= lista.length) return;

    [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
    const anterior = this.elementos();
    this.elementos.set(lista); // se ve el cambio enseguida, sin esperar al backend
    this.aviso.set(null);
    this.ocupado.set(true);
    ordenar(lista.map((x) => x.id)).subscribe({
      next: (ordenada) => {
        this.elementos.set(ordenada);
        this.ocupado.set(false);
      },
      error: (e: unknown) => {
        this.elementos.set(anterior); // vuelve como estaba
        this.aviso.set(mensajeDeError(e));
        this.ocupado.set(false);
      },
    });
  }

  protected leerValor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  /** Categorías y colores van por nombre; los talles, en el orden que les dio la dueña. */
  private ordenada(lista: Elemento[]): Elemento[] {
    return this.config.conOrden
      ? lista
      : [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  private errorFila(id: number, mensaje: string): void {
    this.erroresFila.update((errores) => ({ ...errores, [id]: mensaje }));
  }

  private limpiarErrorFila(id: number): void {
    this.erroresFila.update(({ [id]: _, ...resto }) => resto);
  }
}

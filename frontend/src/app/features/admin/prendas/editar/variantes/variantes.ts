import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { erroresPorCampo, mensajeDeError } from '../../../../../core/api/errores';
import { Boton } from '../../../../../shared/ui/boton';
import { Entrada } from '../../../../../shared/ui/entrada';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Color, ListasApi, Talle } from '../../../listas/listas-api';
import { PrendaDetalle, PrendasApi, Variante } from '../../prendas-api';

/** Stock: un entero de 0 en adelante, sin decimales (RN-1). */
const STOCK_VALIDO = /^\d{1,9}$/;
const STOCK_INVALIDO = 'El stock tiene que ser un número entero, de 0 en adelante';
/** El valor de la opción "Agregar nuevo…" de los selectores. */
const NUEVO = 'nuevo';

/**
 * Las variantes de una prenda (HU-002.5): cada fila es talle + color con su stock.
 * Cada cambio se guarda en el momento, con su propio pedido; el error aparece en la fila donde pasó.
 *
 * Recibe la prenda del padre (input) y le avisa la prenda actualizada (output "cambio"), así el
 * padre sabe, por ejemplo, si ya tiene variantes para poder activarla.
 */
@Component({
  selector: 'app-variantes',
  imports: [RouterLink, Boton, Entrada],
  templateUrl: './variantes.html',
})
export class Variantes {
  private readonly api = inject(PrendasApi);
  private readonly listas = inject(ListasApi);
  private readonly avisos = inject(Avisos);
  protected readonly NUEVO = NUEVO;

  readonly prenda = input.required<PrendaDetalle>();
  readonly cambio = output<PrendaDetalle>();

  protected readonly talles = signal<Talle[]>([]);
  protected readonly colores = signal<Color[]>([]);
  protected readonly ocupado = signal(false);

  // ---- Las filas ----
  /** Lo escrito en el stock de cada fila, por id de variante (si no está, se muestra el guardado). */
  protected readonly stockEscrito = signal<Record<number, string>>({});
  protected readonly erroresFila = signal<Record<number, string>>({});
  /** Stock anterior por id de variante cuando se bajó a mano, para el aviso del CA-27. */
  protected readonly stockAnteriorAlBajar = signal<Record<number, number>>({});
  /** Las filas cuyo stock está viajando al backend. */
  private readonly guardandoStock = signal<ReadonlySet<number>>(new Set());

  // ---- Agregar ----
  protected readonly talleElegido = signal('');
  protected readonly colorElegido = signal('');
  protected readonly stockNuevo = signal('');
  protected readonly errorAgregar = signal<string | null>(null);

  // ---- Crear un talle o un color sin salir de la prenda (CA-15) ----
  protected readonly creando = signal<'talle' | 'color' | null>(null);
  protected readonly nombreNuevo = signal('');
  protected readonly hexNuevo = signal('#000000');
  protected readonly errorCrear = signal<string | null>(null);

  constructor() {
    this.listas.talles().subscribe({ next: (lista) => this.talles.set(lista) });
    this.listas.colores().subscribe({ next: (lista) => this.colores.set(lista) });
  }

  // ---- Filas: stock y quitar ----

  protected stockDe(variante: Variante): string {
    return this.stockEscrito()[variante.id] ?? String(variante.stock);
  }

  /** true si lo escrito es distinto de lo guardado: ahí aparece "Guardar". */
  protected cambioStock(variante: Variante): boolean {
    return this.stockDe(variante) !== String(variante.stock);
  }

  protected escribirStock(variante: Variante, evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.stockEscrito.update((escritos) => ({ ...escritos, [variante.id]: valor }));
    this.limpiarErrorFila(variante.id);
    this.limpiarAvisoBaja(variante.id);
  }

  /**
   * CA-14: el stock nuevo queda guardado. Nunca negativo ni con decimales.
   * Se llama solo al salir del campo (change), así el cambio no se pierde si la dueña se va de la pantalla
   * sin tocar "Guardar" (hallazgo del code review). También desde el botón "Guardar" de la fila.
   */
  protected guardarStock(variante: Variante): void {
    // Sin cambios, o ya viajando: tocar "Guardar" dispara también el change del campo, y no tiene que ir dos veces
    if (!this.cambioStock(variante) || this.guardandoStock().has(variante.id)) return;
    const valor = this.stockDe(variante).trim();
    if (!STOCK_VALIDO.test(valor)) {
      this.errorFila(variante.id, STOCK_INVALIDO);
      return;
    }
    const anterior = variante.stock;
    this.ocupado.set(true);
    this.marcarGuardando(variante.id, true);
    this.api.cambiarStock(this.prenda().id, variante.id, Number(valor), anterior).subscribe({
      next: (actualizada) => {
        this.ocupado.set(false);
        this.marcarGuardando(variante.id, false);
        this.stockEscrito.update(({ [variante.id]: _, ...resto }) => resto);
        if (actualizada.stock < anterior) {
          this.stockAnteriorAlBajar.update((avisos) => ({ ...avisos, [variante.id]: anterior }));
        } else {
          this.limpiarAvisoBaja(variante.id);
        }
        this.avisar(
          this.prenda().variantes.map((v) => (v.id === actualizada.id ? actualizada : v)),
          'Stock guardado',
        );
      },
      error: (e: unknown) => {
        this.ocupado.set(false);
        this.marcarGuardando(variante.id, false);
        this.errorFila(variante.id, erroresPorCampo(e)['stock'] ?? mensajeDeError(e));
        if (e instanceof HttpErrorResponse && e.status === 409) this.traerStockActual(variante.id);
      },
    });
  }

  /** El stock cambió mientras la pantalla estaba abierta (por ejemplo, por una venta): muestra el actual. */
  private traerStockActual(varianteId: number): void {
    this.api.detalle(this.prenda().id).subscribe({
      next: ({ variantes }) => {
        this.stockEscrito.update(({ [varianteId]: _, ...resto }) => resto);
        this.limpiarAvisoBaja(varianteId);
        this.cambio.emit({ ...this.prenda(), variantes });
      },
      error: () => undefined, // el mensaje de la fila ya dice cuál es el stock actual
    });
  }

  /** CA-16: se quita después de confirmar. Si es la última de una prenda activa, el backend no deja (CA-25). */
  protected quitar(variante: Variante): void {
    if (
      !window.confirm(`¿Quitar la variante ${variante.talle.nombre} · ${variante.color.nombre}?`)
    ) {
      return;
    }
    this.ocupado.set(true);
    this.api.quitarVariante(this.prenda().id, variante.id).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.avisar(
          this.prenda().variantes.filter((v) => v.id !== variante.id),
          'Variante quitada',
        );
      },
      error: (e: unknown) => {
        this.ocupado.set(false);
        this.errorFila(variante.id, mensajeDeError(e));
      },
    });
  }

  // ---- Agregar una variante ----

  protected elegirTalle(evento: Event): void {
    this.elegir('talle', (evento.target as HTMLSelectElement).value);
  }

  protected elegirColor(evento: Event): void {
    this.elegir('color', (evento.target as HTMLSelectElement).value);
  }

  protected escribirStockNuevo(evento: Event): void {
    this.stockNuevo.set((evento.target as HTMLInputElement).value);
  }

  /** CA-12 y CA-13: la agrega, o dice que la combinación ya existe. */
  protected agregar(evento: Event): void {
    evento.preventDefault();
    this.errorAgregar.set(null);
    const stock = this.stockNuevo().trim();
    if (!this.talleElegido() || !this.colorElegido()) {
      this.errorAgregar.set('Elegí el talle y el color');
      return;
    }
    if (!STOCK_VALIDO.test(stock)) {
      this.errorAgregar.set(STOCK_INVALIDO);
      return;
    }
    this.ocupado.set(true);
    this.api
      .agregarVariante(
        this.prenda().id,
        Number(this.talleElegido()),
        Number(this.colorElegido()),
        Number(stock),
      )
      .subscribe({
        next: (nueva) => {
          this.ocupado.set(false);
          this.talleElegido.set('');
          this.colorElegido.set('');
          this.stockNuevo.set('');
          this.avisar([...this.prenda().variantes, nueva], 'Variante agregada');
        },
        error: (e: unknown) => {
          this.ocupado.set(false);
          const campos = erroresPorCampo(e);
          this.errorAgregar.set(Object.values(campos)[0] ?? mensajeDeError(e));
        },
      });
  }

  // ---- Crear un talle o un color nuevo (CA-15) ----

  protected escribirNombreNuevo(evento: Event): void {
    this.nombreNuevo.set((evento.target as HTMLInputElement).value);
  }

  protected escribirHexNuevo(evento: Event): void {
    this.hexNuevo.set((evento.target as HTMLInputElement).value);
  }

  protected cancelarCreacion(): void {
    this.creando.set(null);
  }

  /** Lo crea en su lista y lo deja elegido en el selector, sin salir de la prenda. */
  protected crear(evento: Event): void {
    evento.preventDefault();
    const nombre = this.nombreNuevo().trim();
    if (!nombre) {
      this.errorCrear.set('El nombre es obligatorio');
      return;
    }
    const error = (e: unknown) => {
      this.ocupado.set(false);
      const campos = erroresPorCampo(e);
      this.errorCrear.set(Object.values(campos)[0] ?? mensajeDeError(e));
    };
    this.ocupado.set(true);
    if (this.creando() === 'talle') {
      this.listas.crearTalle(nombre).subscribe({
        next: (talle) => {
          this.talles.update((lista) => [...lista, talle]);
          this.talleElegido.set(String(talle.id));
          this.terminarCreacion('Talle creado');
        },
        error,
      });
    } else {
      this.listas.crearColor(nombre, this.hexNuevo().toUpperCase()).subscribe({
        next: (color) => {
          this.colores.update((lista) =>
            [...lista, color].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
          );
          this.colorElegido.set(String(color.id));
          this.terminarCreacion('Color creado');
        },
        error,
      });
    }
  }

  // ---- Ayudantes ----

  private elegir(que: 'talle' | 'color', valor: string): void {
    if (valor === NUEVO) {
      // Abre el mini formulario; el selector vuelve a "Elegí…" hasta que se cree el nuevo
      (que === 'talle' ? this.talleElegido : this.colorElegido).set('');
      this.creando.set(que);
      this.nombreNuevo.set('');
      this.hexNuevo.set('#000000');
      this.errorCrear.set(null);
      return;
    }
    (que === 'talle' ? this.talleElegido : this.colorElegido).set(valor);
  }

  private terminarCreacion(mensaje: string): void {
    this.avisos.mostrar(mensaje);
    this.ocupado.set(false);
    this.creando.set(null);
  }

  /** Le pasa al padre la prenda con las variantes nuevas, ordenadas como las muestra el backend. */
  private avisar(variantes: Variante[], mensaje: string): void {
    this.avisos.mostrar(mensaje); // sin esto no se nota que el cambio ya quedó guardado
    const lugar = (v: Variante) => {
      const i = this.talles().findIndex((t) => t.id === v.talle.id);
      return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    const ordenadas = [...variantes].sort(
      (a, b) => lugar(a) - lugar(b) || a.color.nombre.localeCompare(b.color.nombre, 'es'),
    );
    this.cambio.emit({ ...this.prenda(), variantes: ordenadas });
  }

  private marcarGuardando(id: number, guardando: boolean): void {
    this.guardandoStock.update((ids) => {
      const nuevos = new Set(ids);
      if (guardando) nuevos.add(id);
      else nuevos.delete(id);
      return nuevos;
    });
  }

  private errorFila(id: number, mensaje: string): void {
    this.erroresFila.update((errores) => ({ ...errores, [id]: mensaje }));
  }

  private limpiarErrorFila(id: number): void {
    this.erroresFila.update(({ [id]: _, ...resto }) => resto);
  }

  private limpiarAvisoBaja(id: number): void {
    this.stockAnteriorAlBajar.update(({ [id]: _, ...resto }) => resto);
  }
}

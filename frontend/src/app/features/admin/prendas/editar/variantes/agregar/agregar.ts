import {
  Component,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { erroresPorCampo, mensajeDeError } from '../../../../../../core/api/errores';
import { Avisos } from '../../../../../../shared/ui/aviso';
import { Boton } from '../../../../../../shared/ui/boton';
import { Contador } from '../../../../../../shared/ui/contador';
import { Entrada } from '../../../../../../shared/ui/entrada';
import { Muestra } from '../../../../../../shared/ui/muestra';
import { Color, ListasApi, Talle } from '../../../../listas/listas-api';
import { PrendasApi, Variante } from '../../../prendas-api';
import { STOCK_INVALIDO, STOCK_VALIDO, moverStock } from '../stock';

/** El valor de la opción "Agregar uno nuevo" de los selectores. */
const NUEVO = 'nuevo';

/**
 * El formulario para sumarle un talle y color a una prenda (CA-12 a CA-15 de la 002). Si el talle o el color no
 * están en las listas, se crean desde acá.
 */
@Component({
  selector: 'app-agregar-variante',
  imports: [Boton, Contador, Entrada, Muestra],
  templateUrl: './agregar.html',
})
export class AgregarVariante {
  private readonly api = inject(PrendasApi);
  private readonly listas = inject(ListasApi);
  private readonly avisos = inject(Avisos);
  protected readonly NUEVO = NUEVO;

  readonly prendaId = input.required<number>();
  readonly talles = model.required<Talle[]>();
  readonly colores = model.required<Color[]>();
  readonly agregada = output<Variante>();

  private readonly primero = viewChild.required<ElementRef<HTMLSelectElement>>('primero');

  protected readonly talleElegido = signal('');
  protected readonly colorElegido = signal('');
  protected readonly stock = signal('1');
  protected readonly agregando = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly error = signal<string | null>(null);

  // ---- Crear un talle o un color sin salir de la prenda (CA-15) ----
  protected readonly creando = signal<'talle' | 'color' | null>(null);
  protected readonly nombreNuevo = signal('');
  protected readonly hexNuevo = signal('#000000');
  protected readonly errorCrear = signal<string | null>(null);

  enfocar(): void {
    this.primero().nativeElement.focus();
  }

  protected elegir(que: 'talle' | 'color', evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    const elegido = que === 'talle' ? this.talleElegido : this.colorElegido;
    this.error.set(null);
    if (select.value !== NUEVO) {
      elegido.set(select.value);
      return;
    }
    // Abre el mini formulario. El selector vuelve al principio hasta que se cree el nuevo: a mano, porque si no
    // había nada elegido la signal no cambia, y quedaría en "Agregar uno nuevo"
    elegido.set('');
    select.value = '';
    this.creando.set(que);
    this.nombreNuevo.set('');
    this.hexNuevo.set('#000000');
    this.errorCrear.set(null);
  }

  protected sumarStock(paso: -1 | 1): void {
    this.stock.update((stock) => moverStock(stock, 0, paso));
  }

  /** CA-12 y CA-13: la agrega, o dice que la combinación ya existe. */
  protected agregar(evento: Event): void {
    evento.preventDefault();
    if (this.ocupado()) return;
    this.error.set(null);
    const stock = this.stock().trim();
    if (!this.talleElegido() || !this.colorElegido()) {
      this.error.set('Elegí un talle y un color.');
      return;
    }
    if (!STOCK_VALIDO.test(stock)) {
      this.error.set(STOCK_INVALIDO);
      return;
    }
    this.ocupado.set(true);
    this.agregando.set(true);
    this.api
      .agregarVariante(
        this.prendaId(),
        Number(this.talleElegido()),
        Number(this.colorElegido()),
        Number(stock),
      )
      .subscribe({
        next: (nueva) => {
          this.ocupado.set(false);
          this.agregando.set(false);
          this.talleElegido.set(''); // el color queda: lo más común es cargar sus otros talles
          this.stock.set('1');
          this.agregada.emit(nueva);
        },
        error: (e: unknown) => {
          this.ocupado.set(false);
          this.agregando.set(false);
          this.error.set(Object.values(erroresPorCampo(e))[0] ?? mensajeDeError(e));
        },
      });
  }

  protected escribirNombreNuevo(evento: Event): void {
    this.nombreNuevo.set((evento.target as HTMLInputElement).value);
  }

  protected escribirHexNuevo(evento: Event): void {
    this.hexNuevo.set((evento.target as HTMLInputElement).value);
  }

  /** Lo crea en su lista y lo deja elegido en el selector, sin salir de la prenda. */
  protected crear(evento: Event): void {
    evento.preventDefault();
    if (this.ocupado()) return;
    const nombre = this.nombreNuevo().trim();
    if (!nombre) {
      this.errorCrear.set('El nombre es obligatorio');
      return;
    }
    const error = (e: unknown) => {
      this.ocupado.set(false);
      this.errorCrear.set(Object.values(erroresPorCampo(e))[0] ?? mensajeDeError(e));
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

  private terminarCreacion(mensaje: string): void {
    this.avisos.mostrar(mensaje);
    this.ocupado.set(false);
    this.creando.set(null);
  }
}

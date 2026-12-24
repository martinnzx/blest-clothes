import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { fromEvent } from 'rxjs';

import { erroresPorCampo, mensajeDeError } from '../../../../../core/api/errores';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Boton } from '../../../../../shared/ui/boton';
import { Confirmacion } from '../../../../../shared/ui/confirmacion';
import { Contador } from '../../../../../shared/ui/contador';
import { Icono } from '../../../../../shared/ui/icono';
import { Titulo } from '../../../../../shared/ui/titulo';
import { Color, ListasApi, Talle } from '../../../listas/listas-api';
import { agruparPorColor } from '../../agrupar-por-color';
import { PrendaDetalle, PrendasApi, Variante } from '../../prendas-api';
import { AgregarVariante } from './agregar/agregar';
import { STOCK_INVALIDO, STOCK_VALIDO, moverStock } from './stock';

/** Cuánto se espera después del último toque en − o + para guardar, en milisegundos. */
const ESPERA_PARA_GUARDAR = 1500;

type PorVariante<T> = Readonly<Record<number, T>>;

/**
 * El stock de una prenda, agrupado por color (HU-002.5, CA-45 a CA-47 del rediseño visual). Cada talle se guarda por
 * separado, con su propio pedido, y el error aparece en el talle donde pasó.
 *
 * Cuándo se guarda:
 *   − o +      1,5 segundos después del último toque: cinco toques son un solo pedido
 *   escribir   al salir del campo o con Enter
 *   siempre    al tocar "Guardar", al salir de la pantalla y al pasar a otra app o bloquear el celular
 *
 * De cada talle viaja un solo pedido por vez. Lo que se cambia mientras tanto se manda cuando ese termina, con el
 * stock que quedó guardado como "anterior": si no, el backend lo rechazaría como si lo hubiera cambiado una venta.
 *
 * Recibe la prenda del padre (input) y le avisa la prenda actualizada (output "cambio"), así el padre sabe, por
 * ejemplo, si ya tiene variantes para poder activarla.
 */
@Component({
  selector: 'app-variantes',
  imports: [RouterLink, AgregarVariante, Boton, Contador, Icono, Titulo],
  templateUrl: './variantes.html',
})
export class Variantes {
  private readonly api = inject(PrendasApi);
  private readonly listas = inject(ListasApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacion = inject(Confirmacion);
  private readonly inyector = inject(Injector);

  readonly prenda = input.required<PrendaDetalle>();
  readonly cambio = output<PrendaDetalle>();

  protected readonly talles = signal<Talle[]>([]);
  protected readonly colores = signal<Color[]>([]);
  /** No cargaron los talles o los colores: sin ellos no se puede agregar. */
  protected readonly errorListas = signal(false);

  /**
   * Las variantes guardadas. Es una copia de las de la prenda que se actualiza en el acto: la prenda vuelve del padre
   * recién en el próximo dibujo, y no vuelve más si ya se salió de la pantalla.
   */
  private readonly variantes = linkedSignal(() => this.prenda().variantes);

  protected readonly porColor = computed(() => agruparPorColor(this.variantes()));

  /** Lo que se ve en cada número, si todavía no se guardó. */
  private readonly escritos = signal<PorVariante<string>>({});
  /** Lo que está viajando al backend, tal como se escribió. */
  private readonly guardando = signal<PorVariante<string>>({});
  protected readonly errores = signal<PorVariante<string>>({});
  /** El stock de antes de empezar a bajarlo a mano, para "¿Fue una venta?" (CA-27 de la 005). */
  protected readonly antesDeBajar = signal<PorVariante<number>>({});
  /** Los talles que esperan el stock actual, porque cambió mientras tanto. */
  protected readonly trayendo = signal<ReadonlySet<number>>(new Set());
  /** Se está quitando un talle. */
  protected readonly ocupado = signal(false);

  // Sin signals: no se dibujan
  private readonly relojes = new Map<number, ReturnType<typeof setTimeout>>();
  /** Los que cambiaron mientras viajaba su pedido: se guardan de nuevo al terminar. */
  private readonly otraVez = new Set<number>();
  private cerrada = false;
  private olvidada = false;

  // ---- Agregar ----
  private readonly pidioAgregar = signal(false);
  /** Sin ningún talle, el formulario ya está abierto: es lo que sigue. */
  protected readonly abierto = computed(() => this.pidioAgregar() || this.variantes().length === 0);
  private readonly formulario = viewChild(AgregarVariante);

  constructor() {
    this.cargarListas();

    const documento = inject(DOCUMENT);
    fromEvent(documento, 'visibilitychange')
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (documento.visibilityState === 'hidden') this.guardarTodo();
      });
    inject(DestroyRef).onDestroy(() => {
      this.cerrada = true;
      if (!this.olvidada) this.guardarTodo();
    });
  }

  protected cargarListas(): void {
    this.errorListas.set(false);
    const error = () => this.errorListas.set(true);
    this.listas.talles().subscribe({ next: (lista) => this.talles.set(lista), error });
    this.listas.colores().subscribe({ next: (lista) => this.colores.set(lista), error });
  }

  // ---- Lo que se ve en cada talle ----

  protected nombreDe(variante: Variante): string {
    return `${variante.talle.nombre} ${variante.color.nombre.toLowerCase()}`;
  }

  protected stockDe(variante: Variante): string {
    return this.escritos()[variante.id] ?? String(variante.stock);
  }

  protected situacionDe(variante: Variante): 'cambio' | 'guardando' | 'quieto' {
    const viajando = this.guardando()[variante.id];
    if (viajando !== undefined && viajando === this.stockDe(variante)) return 'guardando';
    return this.stockDe(variante) === String(variante.stock) && viajando === undefined
      ? 'quieto'
      : 'cambio';
  }

  // ---- Cambiar y guardar el stock ----

  protected sumar(variante: Variante, paso: -1 | 1): void {
    const { id, stock } = variante;
    this.escribir(id, moverStock(this.stockDe(variante), stock, paso));
    this.relojes.set(
      id,
      setTimeout(() => this.guardar(id), ESPERA_PARA_GUARDAR),
    );
  }

  protected escribir(id: number, valor: string): void {
    this.dejarDeEsperar(id);
    this.escritos.update((escritos) => ({ ...escritos, [id]: valor }));
    this.errores.update((errores) => sin(errores, id));
  }

  /** Nunca negativo ni con decimales (CA-14 de la 002). Se puede llamar de más: si no hay nada que guardar, no hace nada. */
  protected guardar(id: number): void {
    this.dejarDeEsperar(id);
    const variante = this.buscar(id);
    if (!variante || this.trayendo().has(id)) return;
    const texto = this.stockDe(variante);
    const viajando = this.guardando()[id];
    if (viajando !== undefined) {
      if (texto !== viajando) this.otraVez.add(id);
      return;
    }
    if (texto === String(variante.stock)) {
      // Volvió al número guardado: se olvida, para que no parezca un cambio si después ese stock se actualiza
      this.escritos.update((escritos) => sin(escritos, id));
      return;
    }
    if (!STOCK_VALIDO.test(texto.trim())) {
      this.fallo(variante, STOCK_INVALIDO);
      return;
    }
    this.mandar(variante, texto);
  }

  private mandar(variante: Variante, texto: string): void {
    const { id, stock: anterior } = variante;
    this.guardando.update((guardando) => ({ ...guardando, [id]: texto }));
    this.errores.update((errores) => sin(errores, id));
    this.api.cambiarStock(this.prenda().id, id, Number(texto), anterior).subscribe({
      next: (actualizada) => {
        this.guardando.update((guardando) => sin(guardando, id));
        if (this.escritos()[id] === texto) this.escritos.update((escritos) => sin(escritos, id));
        // Bajar de 3 a 2 y después a 1 son dos guardados, pero el número de antes sigue siendo 3
        const antes = this.antesDeBajar()[id] ?? anterior;
        this.antesDeBajar.update((numeros) =>
          actualizada.stock < antes ? { ...numeros, [id]: antes } : sin(numeros, id),
        );
        this.actualizar(
          this.variantes().map((v) => (v.id === id ? actualizada : v)),
          'Stock guardado',
        );
        if (this.otraVez.has(id)) this.guardar(id);
      },
      error: (e: unknown) => {
        this.guardando.update((guardando) => sin(guardando, id));
        const actual = this.buscar(id);
        if (!actual) return; // se quitó mientras tanto
        const cambioMientrasTanto = e instanceof HttpErrorResponse && e.status === 409;
        if (this.otraVez.has(id) && !cambioMientrasTanto) {
          this.guardar(id); // el número nuevo hace de reintento
          return;
        }
        this.fallo(actual, erroresPorCampo(e)['stock'] ?? mensajeDeError(e));
        if (cambioMientrasTanto) this.traerStockActual(id);
      },
    });
  }

  /**
   * El stock cambió mientras la pantalla estaba abierta (por ejemplo, por una venta): muestra el actual.
   *
   * Los otros talles también se actualizan, salvo los que tienen algo sin guardar. Esos conservan el stock que la
   * dueña vio al cambiarlos, que viaja como "anterior": si también se vendieron, el backend los rechaza y avisa. Con
   * el stock nuevo, el número escrito antes de la venta la pisaría.
   *
   * Lo que se agregó, se quitó o se guardó mientras viajaba este pedido también queda como está: la respuesta puede
   * ser de antes.
   */
  private traerStockActual(id: number): void {
    this.dejarDeEsperar(id);
    if (this.cerrada) return;
    this.trayendo.update((ids) => new Set(ids).add(id));
    const alPedir = this.variantes();
    const terminar = () =>
      this.trayendo.update((ids) => new Set([...ids].filter((otro) => otro !== id)));
    this.api.detalle(this.prenda().id).subscribe({
      next: ({ variantes }) => {
        terminar();
        this.escritos.update((escritos) => sin(escritos, id));
        this.antesDeBajar.update((numeros) => sin(numeros, id));
        const distinta = (v: Variante) => !alPedir.includes(v); // cada cambio es un objeto nuevo
        const quedan = this.variantes().filter(
          (v) => distinta(v) || v.id in this.escritos() || v.id in this.guardando(),
        );
        const quitadas = alPedir.filter((v) => !this.buscar(v.id));
        const resueltas = new Set([...quedan, ...quitadas].map((v) => v.id));
        this.actualizar([...quedan, ...variantes.filter((v) => !resueltas.has(v.id))]);
      },
      error: terminar, // el mensaje del talle ya dice cuál es el stock actual
    });
  }

  private guardarTodo(): void {
    for (const id of Object.keys(this.escritos())) this.guardar(Number(id));
  }

  /** La prenda se está borrando: no se manda nada solo hasta saber si se borró. */
  esperar(): void {
    for (const id of this.relojes.keys()) this.dejarDeEsperar(id);
  }

  /** La prenda se borró: lo que no se guardó ya no importa. */
  olvidar(): void {
    this.esperar();
    this.olvidada = true;
  }

  // ---- Agregar y quitar ----

  protected abrir(): void {
    this.pidioAgregar.set(true);
    // El botón desaparece: el foco sigue en el formulario
    afterNextRender(() => this.formulario()?.enfocar(), { injector: this.inyector });
  }

  protected agregar(nueva: Variante): void {
    this.pidioAgregar.set(true); // queda abierto, para cargar los otros talles
    this.actualizar([...this.variantes(), nueva], 'Talle y color agregado');
  }

  /** CA-16 de la 002. Si es la última de una prenda activa, el backend no deja (CA-25). */
  protected async quitar({ id, ...variante }: Variante): Promise<void> {
    const nombre = this.nombreDe({ id, ...variante });
    const si = await this.confirmacion.preguntar({
      titulo: `¿Quitar ${nombre}?`,
      detalle: 'Se borra de la prenda, con su stock.',
      accion: 'Quitar',
      peligro: true,
    });
    const actual = this.buscar(id);
    if (!si || !actual) return;
    this.dejarDeEsperar(id);
    this.ocupado.set(true);
    this.api.quitarVariante(this.prenda().id, id).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.escritos.update((escritos) => sin(escritos, id));
        this.actualizar(
          this.variantes().filter((v) => v.id !== id),
          'Talle y color quitado',
        );
      },
      error: (e: unknown) => {
        this.ocupado.set(false);
        this.fallo(actual, mensajeDeError(e));
      },
    });
  }

  // ---- Ayudantes ----

  private buscar(id: number): Variante | undefined {
    return this.variantes().find((v) => v.id === id);
  }

  private dejarDeEsperar(id: number): void {
    clearTimeout(this.relojes.get(id));
    this.relojes.delete(id);
    this.otraVez.delete(id);
  }

  /** En el talle donde pasó. Si ya se salió de la pantalla, en el aviso general, que queda hasta que lo cierra. */
  private fallo(variante: Variante, mensaje: string): void {
    if (this.cerrada) {
      if (this.olvidada) return;
      this.avisos.mostrarError(
        `No se guardó el stock de ${this.nombreDe(variante)} de "${this.prenda().nombre}". ${mensaje}`,
      );
    } else {
      this.errores.update((errores) => ({ ...errores, [variante.id]: mensaje }));
    }
  }

  /** Muestra las variantes nuevas, ordenadas como las manda el backend, y le pasa la prenda al padre. */
  private actualizar(variantes: Variante[], mensaje?: string): void {
    if (mensaje) this.avisos.mostrar(mensaje); // sin esto no se nota que el cambio ya quedó guardado
    const lugar = (v: Variante) => {
      const i = this.talles().findIndex((t) => t.id === v.talle.id);
      return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    const ordenadas = [...variantes].sort(
      (a, b) => lugar(a) - lugar(b) || a.color.nombre.localeCompare(b.color.nombre, 'es'),
    );
    this.variantes.set(ordenadas);
    if (!this.cerrada) this.cambio.emit({ ...this.prenda(), variantes: ordenadas });
  }
}

function sin<T>(valores: PorVariante<T>, id: number): PorVariante<T> {
  const { [id]: _, ...resto } = valores;
  return resto;
}

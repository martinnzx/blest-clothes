import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Boton } from '../../../../shared/ui/boton';
import { Miniatura } from '../../../../shared/ui/miniatura';
import { Titulo } from '../../../../shared/ui/titulo';
import { AlertaStock, VarianteEnAlerta } from '../dashboard-api';

/** Lo que entra en la fila: 5 prendas, y 2 talles de cada una (CA-40 del rediseño visual). */
const PRENDAS_EN_LA_FILA = 5;
const TALLES_EN_LA_FILA = 2;

/**
 * "Para reponer": las prendas activas con stock bajo, en el orden del backend (HU-006.2). Arranca como una fila de
 * fotos que se desliza; "Ver las N" muestra todas con todos sus talles, y "Ver menos" vuelve a la fila (CA-41).
 * Si al actualizarse los datos siguen sin entrar en la fila, queda como la dejó la dueña.
 */
@Component({
  selector: 'app-alertas',
  imports: [RouterLink, Boton, Miniatura, Titulo],
  templateUrl: './alertas.html',
})
export class Alertas {
  readonly alertas = input.required<AlertaStock[]>();

  private readonly pidioTodas = signal(false);

  protected readonly noEntranTodas = computed(
    () =>
      this.alertas().length > PRENDAS_EN_LA_FILA ||
      this.alertas().some((alerta) => alerta.variantes.length > TALLES_EN_LA_FILA),
  );
  protected readonly desplegada = computed(() => this.pidioTodas() && this.noEntranTodas());

  protected readonly visibles = computed(() => {
    if (this.desplegada()) return this.alertas().map((alerta) => ({ ...alerta, ocultos: 0 }));
    return this.alertas()
      .slice(0, PRENDAS_EN_LA_FILA)
      .map((alerta) => ({
        ...alerta,
        variantes: alerta.variantes.slice(0, TALLES_EN_LA_FILA),
        ocultos: Math.max(0, alerta.variantes.length - TALLES_EN_LA_FILA),
      }));
  });

  protected readonly textoDelBoton = computed(() => {
    if (this.desplegada()) return 'Ver menos';
    const cantidad = this.alertas().length;
    // Con una sola prenda, lo que no entra son sus talles
    return cantidad === 1 ? 'Ver todo' : `Ver las ${cantidad}`;
  });

  protected alternar(): void {
    this.pidioTodas.set(!this.desplegada());
  }

  protected estadoDe({ stock }: VarianteEnAlerta): string {
    if (stock === 0) return 'agotado';
    return stock === 1 ? 'queda 1' : `quedan ${stock}`;
  }
}

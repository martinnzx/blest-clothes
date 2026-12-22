import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Boton } from '../../../../shared/ui/boton';
import { Miniatura } from '../../../../shared/ui/miniatura';
import { AlertaStock, VarianteEnAlerta } from '../dashboard-api';

const LIMITE_INICIAL = 5;

/**
 * Lista de prendas activas con stock bajo (HU-006.2): respeta el orden del backend, muestra las
 * primeras 5 con un botón "Ver todas" cuando hay más y conserva la lista desplegada al refrescar.
 */
@Component({
  selector: 'app-alertas',
  imports: [RouterLink, Boton, Miniatura],
  templateUrl: './alertas.html',
})
export class Alertas {
  readonly alertas = input.required<AlertaStock[]>();

  protected readonly mostrandoTodas = signal(false);

  protected readonly visibles = computed(() => {
    const todas = this.alertas();
    return this.mostrandoTodas() ? todas : todas.slice(0, LIMITE_INICIAL);
  });

  protected readonly hayMas = computed(
    () => !this.mostrandoTodas() && this.alertas().length > LIMITE_INICIAL,
  );

  protected readonly cantidadTexto = computed(() => {
    const total = this.alertas().length;
    return total === 1 ? '1 prenda' : `${total} prendas`;
  });

  protected verTodas(): void {
    this.mostrandoTodas.set(true);
  }

  protected descripcionVariante(variante: VarianteEnAlerta): string {
    const estado =
      variante.stock === 0
        ? 'agotado'
        : variante.stock === 1
          ? 'queda 1'
          : `quedan ${variante.stock}`;
    return `${variante.talle} · ${variante.color}: ${estado}`;
  }
}

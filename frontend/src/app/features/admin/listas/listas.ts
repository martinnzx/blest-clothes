import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** El menú de "Listas": los tres accesos a Categorías, Talles y Colores. */
@Component({
  selector: 'app-listas',
  imports: [RouterLink],
  template: `
    <section class="flex flex-col gap-4 pt-2">
      <h2 class="text-2xl font-semibold text-neutral-900">Listas</h2>
      <p class="text-sm text-neutral-600">Lo que usás para cargar las prendas.</p>
      <nav aria-label="Listas" class="flex flex-col gap-3">
        @for (lista of listas; track lista.ruta) {
          <a
            [routerLink]="lista.ruta"
            class="flex min-h-14 items-center justify-between rounded-lg border border-neutral-200 px-4 text-base font-semibold text-neutral-900 active:bg-neutral-100"
          >
            {{ lista.nombre }}
            <span aria-hidden="true" class="text-neutral-400">›</span>
          </a>
        }
      </nav>
    </section>
  `,
})
export class Listas {
  protected readonly listas = [
    { nombre: 'Categorías', ruta: '/admin/listas/categorias' },
    { nombre: 'Talles', ruta: '/admin/listas/talles' },
    { nombre: 'Colores', ruta: '/admin/listas/colores' },
  ];
}

import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** El menú de "Listas": los tres accesos a Categorías, Talles y Colores. */
@Component({
  selector: 'app-listas',
  imports: [RouterLink],
  template: `
    <section class="flex flex-col gap-4 px-4 pt-5 pb-8">
      <h1 class="font-serif text-3xl font-medium text-tinta">Listas</h1>
      <p class="text-sm text-tinta-suave">Lo que usás para cargar las prendas.</p>
      <nav aria-label="Listas" class="flex flex-col gap-3">
        @for (lista of listas; track lista.ruta) {
          <a
            [routerLink]="lista.ruta"
            class="flex min-h-14 items-center justify-between rounded-lg border border-borde bg-superficie px-4 text-base font-medium text-tinta active:bg-marca-suave"
          >
            {{ lista.nombre }}
            <span aria-hidden="true" class="text-xl text-marca">›</span>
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

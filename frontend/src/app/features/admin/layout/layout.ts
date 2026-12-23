import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { Auth } from '../../../core/auth/auth';
import { datosDeLaPantalla } from '../../../shared/datos-de-ruta';
import { AccionesFijas } from '../../../shared/ui/accion-fija';
import { Aviso } from '../../../shared/ui/aviso';
import { Barra, DestinoBarra } from '../../../shared/ui/barra';
import { Boton } from '../../../shared/ui/boton';
import { Confirmacion, HojaConfirmacion } from '../../../shared/ui/confirmacion';
import { Icono } from '../../../shared/ui/icono';
import { Logo } from '../../../shared/ui/logo';
import { EncabezadoPropio } from './encabezado-propio';
import { VolverA } from './volver-a-lista';

/**
 * Lo que cada ruta del panel le dice al encabezado, en su `data` (app.routes.ts). Sin nada, es una de las cuatro
 * pantallas principales: el logo y "Salir".
 */
export interface EncabezadoPanel {
  /** La flecha de la izquierda, en lugar de "Salir". El nombre es lo que lee el lector de pantalla. */
  volver?: { ruta: string; nombre: string };
  /** El título de la pantalla, en lugar del logo ("Nueva venta"). */
  titulo?: string;
}

/**
 * El marco de todas las pantallas del panel: el encabezado blanco, fijo arriba (CA-32 del rediseño visual), la
 * pantalla actual y la barra con Inicio, Prendas, Ventas y Listas (CA-33).
 *
 * Es una ruta padre con hijas (app.routes.ts): Angular dibuja este componente una sola vez y va cambiando solo lo
 * de adentro del <router-outlet> cuando la dueña navega.
 */
@Component({
  selector: 'app-layout',
  imports: [Aviso, Barra, Boton, HojaConfirmacion, Icono, Logo, RouterLink, RouterOutlet, VolverA],
  templateUrl: './layout.html',
})
export class Layout {
  private readonly auth = inject(Auth);
  private readonly confirmacion = inject(Confirmacion);
  protected readonly accionesFijas = inject(AccionesFijas);

  private readonly datos = datosDeLaPantalla<EncabezadoPanel>();
  protected readonly volver = computed(() => this.datos().volver);
  protected readonly titulo = computed(() => this.datos().titulo);
  /** Le gana al de la ruta: por ejemplo, el buscador de "Nueva venta". */
  protected readonly propio = inject(EncabezadoPropio).actual;

  protected readonly destinos: DestinoBarra[] = [
    { texto: 'Inicio', icono: 'inicio', ruta: '/admin', exacta: true },
    { texto: 'Prendas', icono: 'percha', ruta: '/admin/prendas' },
    { texto: 'Ventas', icono: 'bolsa', ruta: '/admin/ventas' },
    { texto: 'Listas', icono: 'etiqueta', ruta: '/admin/listas' },
  ];

  /** Pregunta antes de cerrar la sesión: el ícono está arriba y se puede tocar sin querer (CA-34). */
  protected async salir(): Promise<void> {
    const si = await this.confirmacion.preguntar({
      titulo: '¿Salir del panel?',
      detalle: 'Para volver a entrar vas a necesitar tu email y tu contraseña.',
      accion: 'Salir',
    });
    if (si) this.auth.logout(); // CA-6 de la 001
  }
}

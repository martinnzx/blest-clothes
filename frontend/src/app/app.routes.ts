import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth-guard';
import type { EncabezadoPanel } from './features/admin/layout/layout';
import type { MarcoCatalogo } from './features/catalogo/layout/layout';
import { linkViejoGuard } from './features/catalogo/link-viejo-guard';
import { atrasCierraHoja } from './shared/ui/atras-cierra-hoja';

const listaEditable = () =>
  import('./features/admin/listas/lista-editable/lista-editable').then((m) => m.ListaEditable);

const editarPrenda = () => import('./features/admin/prendas/editar/editar').then((m) => m.Editar);

// La flecha del encabezado del panel, en las pantallas de adentro
const A_PRENDAS = { ruta: '/admin/prendas', nombre: 'Volver a Prendas' };
const A_VENTAS = { ruta: '/admin/ventas', nombre: 'Volver a Ventas' };

export const routes: Routes = [
  // Rutas lazy: el código de cada pantalla se descarga recién cuando alguien entra (bundle inicial chico).
  {
    path: 'admin/login', // pública: no se enlaza desde el catálogo. Va primero para que no la tape 'admin'.
    title: 'Ingresar · Blest Clothes',
    canActivate: [atrasCierraHoja],
    loadComponent: () => import('./features/admin/login/login').then((m) => m.Login),
  },
  {
    // Ruta "padre" de todo el panel: el guard protege cualquier /admin/** (CA-7 de la 001).
    // El Layout (con el encabezado y la barra) se dibuja una vez y las hijas se muestran adentro de su <router-outlet>.
    path: 'admin',
    canActivate: [authGuard],
    canActivateChild: [atrasCierraHoja, authGuard],
    loadComponent: () => import('./features/admin/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        title: 'Panel · Blest Clothes',
        loadComponent: () => import('./features/admin/panel/panel').then((m) => m.Panel),
      },
      {
        path: 'prendas',
        title: 'Prendas · Blest Clothes',
        runGuardsAndResolvers: 'always', // el Atrás puede cambiar solo los filtros (atrasCierraHoja)
        loadComponent: () => import('./features/admin/prendas/lista/lista').then((m) => m.Lista),
      },
      // Crear y editar son la misma pantalla: con id edita, sin id crea.
      // 'prendas/nueva' va antes que 'prendas/:id' para que "nueva" no se tome como un id.
      {
        path: 'prendas/nueva',
        title: 'Nueva prenda · Blest Clothes',
        data: { volver: A_PRENDAS, titulo: 'Nueva prenda' } satisfies EncabezadoPanel,
        loadComponent: editarPrenda,
      },
      {
        path: 'prendas/:id',
        title: 'Prenda · Blest Clothes',
        data: { volver: A_PRENDAS } satisfies EncabezadoPanel,
        loadComponent: editarPrenda,
      },
      {
        path: 'ventas',
        title: 'Ventas · Blest Clothes',
        runGuardsAndResolvers: 'always', // el Atrás puede cambiar solo los filtros (atrasCierraHoja)
        loadComponent: () => import('./features/admin/ventas/lista/lista').then((m) => m.Lista),
      },
      // 'ventas/nueva' va antes que 'ventas/:id' para que "nueva" no se tome como un id.
      {
        path: 'ventas/nueva',
        title: 'Nueva venta · Blest Clothes',
        runGuardsAndResolvers: 'always', // el Atrás puede cambiar solo los filtros (atrasCierraHoja)
        data: { volver: A_VENTAS, titulo: 'Nueva venta' } satisfies EncabezadoPanel,
        loadComponent: () => import('./features/admin/ventas/nueva/nueva').then((m) => m.Nueva),
      },
      {
        path: 'ventas/:id',
        title: 'Venta · Blest Clothes',
        data: { volver: A_VENTAS } satisfies EncabezadoPanel,
        loadComponent: () =>
          import('./features/admin/ventas/detalle/detalle').then((m) => m.Detalle),
      },
      {
        path: 'listas',
        pathMatch: 'full',
        redirectTo: 'listas/categorias',
      },
      // Las tres listas son pestañas de la misma pantalla: data.tipo le dice cuál mostrar.
      {
        path: 'listas/categorias',
        title: 'Categorías · Blest Clothes',
        data: { tipo: 'categorias' },
        loadComponent: listaEditable,
      },
      {
        path: 'listas/talles',
        title: 'Talles · Blest Clothes',
        data: { tipo: 'talles' },
        loadComponent: listaEditable,
      },
      {
        path: 'listas/colores',
        title: 'Colores · Blest Clothes',
        data: { tipo: 'colores' },
        loadComponent: listaEditable,
      },
      // Cualquier /admin/<algo> que no exista vuelve al inicio del panel (y antes pasa por el guard).
      { path: '**', redirectTo: '' },
    ],
  },
  {
    // El catálogo público (feature 003): sin guard. Va después de 'admin' para no taparlo.
    path: '',
    canActivateChild: [atrasCierraHoja],
    loadComponent: () => import('./features/catalogo/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        title: 'Blest Clothes',
        data: { cinta: true } satisfies MarcoCatalogo,
        canActivate: [linkViejoGuard],
        loadComponent: () => import('./features/catalogo/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'prendas',
        title: 'Catálogo · Blest Clothes',
        runGuardsAndResolvers: 'always', // el Atrás puede cambiar solo los filtros (atrasCierraHoja)
        loadComponent: () => import('./features/catalogo/grilla/grilla').then((m) => m.Grilla),
      },
      {
        // El detalle pone su propio título con el nombre de la prenda cuando carga
        path: 'prendas/:id',
        title: 'Prenda · Blest Clothes',
        data: { sinWhatsApp: true } satisfies MarcoCatalogo,
        loadComponent: () => import('./features/catalogo/detalle/detalle').then((m) => m.Detalle),
      },
    ],
  },
  // Cualquier otra dirección vuelve al inicio del catálogo
  { path: '**', redirectTo: '' },
];

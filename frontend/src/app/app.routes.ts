import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth-guard';

const listaEditable = () =>
  import('./features/admin/listas/lista-editable/lista-editable').then((m) => m.ListaEditable);

const editarPrenda = () => import('./features/admin/prendas/editar/editar').then((m) => m.Editar);

export const routes: Routes = [
  // Rutas lazy: el código de cada pantalla se descarga recién cuando alguien entra (bundle inicial chico).
  {
    path: 'admin/login', // pública: no se enlaza desde el catálogo. Va primero para que no la tape 'admin'.
    title: 'Ingresar · Blest Clothes',
    loadComponent: () => import('./features/admin/login/login').then((m) => m.Login),
  },
  {
    // Ruta "padre" de todo el panel: el guard protege cualquier /admin/** (CA-7 de la 001).
    // El Layout (con la barra de abajo) se dibuja una vez y las hijas se muestran adentro de su <router-outlet>.
    path: 'admin',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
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
        loadComponent: () => import('./features/admin/prendas/lista/lista').then((m) => m.Lista),
      },
      // Crear y editar son la misma pantalla: con id edita, sin id crea.
      // 'prendas/nueva' va antes que 'prendas/:id' para que "nueva" no se tome como un id.
      {
        path: 'prendas/nueva',
        title: 'Nueva prenda · Blest Clothes',
        loadComponent: editarPrenda,
      },
      {
        path: 'prendas/:id',
        title: 'Prenda · Blest Clothes',
        loadComponent: editarPrenda,
      },
      {
        path: 'ventas',
        title: 'Ventas · Blest Clothes',
        loadComponent: () => import('./features/admin/ventas/lista/lista').then((m) => m.Lista),
      },
      // 'ventas/nueva' va antes que 'ventas/:id' para que "nueva" no se tome como un id.
      {
        path: 'ventas/nueva',
        title: 'Nueva venta · Blest Clothes',
        loadComponent: () => import('./features/admin/ventas/nueva/nueva').then((m) => m.Nueva),
      },
      {
        path: 'ventas/:id',
        title: 'Venta · Blest Clothes',
        loadComponent: () =>
          import('./features/admin/ventas/detalle/detalle').then((m) => m.Detalle),
      },
      {
        path: 'listas',
        title: 'Listas · Blest Clothes',
        loadComponent: () => import('./features/admin/listas/listas').then((m) => m.Listas),
      },
      // Las tres listas son la misma pantalla: data.tipo le dice cuál mostrar.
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
    loadComponent: () => import('./features/catalogo/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        title: 'Blest Clothes',
        loadComponent: () => import('./features/catalogo/grilla/grilla').then((m) => m.Grilla),
      },
      {
        // El detalle pone su propio título con el nombre de la prenda cuando carga
        path: 'prendas/:id',
        title: 'Prenda · Blest Clothes',
        loadComponent: () => import('./features/catalogo/detalle/detalle').then((m) => m.Detalle),
      },
    ],
  },
  // Cualquier otra dirección vuelve al catálogo
  { path: '**', redirectTo: '' },
];

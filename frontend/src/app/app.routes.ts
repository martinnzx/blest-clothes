import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth-guard';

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
      // Cualquier /admin/<algo> que no exista vuelve al inicio del panel (y antes pasa por el guard).
      { path: '**', redirectTo: '' },
    ],
  },
];

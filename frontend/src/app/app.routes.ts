import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth-guard';

export const routes: Routes = [
  // Rutas lazy: el código de cada pantalla se descarga recién cuando alguien entra (bundle inicial chico).
  {
    path: 'admin/login', // pública: no se enlaza desde el catálogo
    title: 'Ingresar · Blest Clothes',
    loadComponent: () => import('./features/admin/login/login').then((m) => m.Login),
  },
  {
    path: 'admin', // protegida: sin sesión, el guard manda al login (CA-7)
    title: 'Panel · Blest Clothes',
    canActivate: [authGuard],
    loadComponent: () => import('./features/admin/panel/panel').then((m) => m.Panel),
  },
];

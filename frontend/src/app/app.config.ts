import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // scrollPositionRestoration: al ir a otra pantalla arranca arriba, y con el Atrás del navegador
    // vuelve al mismo scroll (el catálogo, CA-15 de la 003; ver CatalogoEstado).
    // canceledNavigationResolution: si un guard frena el Atrás, el historial queda como estaba (atrasCierraHoja).
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    // HttpClient con la lista de interceptores: funciones que se meten en el medio de todos los pedidos.
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};

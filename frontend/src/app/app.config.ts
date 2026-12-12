import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // HttpClient con la lista de interceptores: funciones que se meten en el medio de todos los pedidos.
    // El de auth (que agrega la pulsera) se suma en la T12.
    provideHttpClient(withInterceptors([])),
  ],
};

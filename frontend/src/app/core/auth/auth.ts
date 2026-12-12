import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';

/** Lo que devuelve POST /api/auth/login (ver LoginResponse en el backend). */
export interface LoginResponse {
  token: string;
  expiraEn: string;
}

/** Nombre del "cajón" de localStorage donde se guarda la pulsera. */
export const CLAVE_TOKEN = 'blest_token';

/**
 * La sesión de la admin: guarda la pulsera (JWT), sabe si sigue vigente y sabe entrar y salir.
 *
 * El token vive en dos lugares a la vez:
 * - un signal, para que las pantallas se actualicen solas cuando cambia;
 * - localStorage, para que sobreviva a recargar la página o cerrar la pestaña (CA-4).
 */
@Service()
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  // Al arrancar la app, el signal se inicializa con lo que haya quedado guardado.
  private readonly _token = signal<string | null>(localStorage.getItem(CLAVE_TOKEN));

  /** El token actual, de solo lectura para el resto de la app. */
  readonly token = this._token.asReadonly();

  /**
   * true si hay pulsera y todavía no venció. Es un método (y no un computed) porque depende
   * de la hora actual, que cambia sola sin avisarle a ningún signal.
   */
  estaLogueada(): boolean {
    const vence = vencimientoDe(this._token());
    return vence !== null && vence > Date.now();
  }

  /** Pide la pulsera al backend y, si la da, la guarda. Si las credenciales están mal, el Observable falla con un 401. */
  login(email: string, password: string): Observable<void> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((respuesta) => this.guardar(respuesta.token)),
      map(() => undefined),
    );
  }

  /**
   * Tira la pulsera y vuelve al login (CA-6).
   * @param expirada true cuando la sacamos porque la sesión venció: el login muestra "Tu sesión expiró" (CA-5).
   */
  logout(expirada = false): void {
    localStorage.removeItem(CLAVE_TOKEN);
    this._token.set(null);
    this.router.navigate(['/admin/login'], expirada ? { queryParams: { expirada: 1 } } : {});
  }

  private guardar(token: string): void {
    localStorage.setItem(CLAVE_TOKEN, token);
    this._token.set(token);
  }
}

/**
 * Lee el vencimiento (exp) de un JWT, en milisegundos. Devuelve null si no hay token o si no se puede leer.
 *
 * Un JWT son 3 partes separadas por puntos: encabezado.contenido.firma. El contenido es JSON en base64url,
 * así que cualquiera lo puede LEER (no falsificar: eso lo controla el backend con la firma).
 */
export function vencimientoDe(token: string | null): number | null {
  if (!token) return null;
  try {
    const contenido = token.split('.')[1];
    const json = atob(contenido.replace(/-/g, '+').replace(/_/g, '/')); // base64url → base64 normal
    const exp = JSON.parse(json).exp;
    return typeof exp === 'number' ? exp * 1000 : null; // exp viene en segundos; Date.now() usa milisegundos
  } catch {
    return null; // token roto o trucho: como si no hubiera
  }
}

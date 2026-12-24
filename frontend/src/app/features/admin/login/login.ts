import { Component, OnDestroy, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { Auth } from '../../../core/auth/auth';
import { Boton } from '../../../shared/ui/boton';
import { Campo } from '../../../shared/ui/campo';
import { Entrada } from '../../../shared/ui/entrada';
import { Logo } from '../../../shared/ui/logo';

type NombreCampo = 'email' | 'password';

/**
 * Pantalla de login de la admin (HU-001.1). Mobile-first (constitution §7).
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Boton, Campo, Entrada, Logo],
  templateUrl: './login.html',
})
export class Login implements OnDestroy {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);

  /** El formulario: cada campo con sus reglas (CA-3). nonNullable = al resetear vuelve a '' y no a null. */
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  /** true después del primer intento de envío: desde ahí se muestran los errores de todos los campos. */
  protected readonly intentoEnviar = signal(false);
  protected readonly enviando = signal(false);
  /** Mensaje general debajo del formulario (credenciales incorrectas, sin conexión...). */
  protected readonly error = signal<string | null>(null);
  /**
   * Llegó con ?expirada=1: el interceptor o el guard la sacaron porque venció la sesión (CA-5).
   * Se escucha la URL (no una foto del momento en que se abrió la pantalla): si el router vuelve a
   * esta misma pantalla con otros parámetros, Angular reusa el componente y el aviso tiene que actualizarse.
   */
  protected readonly sesionExpirada = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('expirada') === '1')),
    { requireSync: true },
  );

  constructor() {
    // Que Google no muestre esta página en las búsquedas (no es para las clientas).
    this.meta.updateTag({ name: 'robots', content: 'noindex' });

    // Si ya tiene sesión, no tiene sentido mostrarle el login.
    if (this.auth.estaLogueada()) {
      this.router.navigate(['/admin']);
    }
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'"); // el resto del sitio sí se puede indexar
  }

  /** ¿Mostrar el error de este campo? Solo si está mal y la persona ya lo tocó o intentó enviar. */
  protected mostrarError(campo: NombreCampo): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected mensajeDeError(campo: NombreCampo): string {
    const errores = this.form.controls[campo].errors;
    if (errores?.['required']) {
      return campo === 'email' ? 'Ingresá tu email.' : 'Ingresá tu contraseña.';
    }
    if (errores?.['email']) {
      return 'El email no tiene un formato válido.';
    }
    return '';
  }

  protected ingresar(): void {
    this.intentoEnviar.set(true);
    this.error.set(null);

    if (this.form.invalid) {
      return; // CA-3: con campos vacíos o un email inválido, el formulario no se envía
    }

    this.enviando.set(true);
    const { email, password } = this.form.getRawValue();

    this.auth.login(email, password).subscribe({
      next: () =>
        // CA-1. Al terminar la navegación se libera el botón: si el guard la rebota (por ejemplo,
        // porque el reloj del celular está muy adelantado), la pantalla no queda trabada en "Ingresando…".
        this.router.navigate(['/admin']).finally(() => this.enviando.set(false)),
      error: (e: unknown) => {
        this.enviando.set(false);
        this.form.controls.password.reset(); // por seguridad, no dejar la contraseña escrita
        this.error.set(
          e instanceof HttpErrorResponse && e.status === 401
            ? 'Email o contraseña incorrectos' // CA-2: el mismo mensaje sin importar qué falló
            : 'No pudimos conectarnos. Probá de nuevo en un momento.',
        );
      },
    });
  }
}

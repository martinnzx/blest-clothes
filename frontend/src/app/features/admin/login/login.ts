import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { Auth } from '../../../core/auth/auth';

type Campo = 'email' | 'password';

/**
 * Pantalla de login de la admin (HU-001.1). Mobile-first (constitution §7).
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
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
  /** Llegó con ?expirada=1: el interceptor o el guard la sacaron porque venció la sesión (CA-5). */
  protected readonly sesionExpirada = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('expirada') === '1',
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
  protected mostrarError(campo: Campo): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected mensajeDeError(campo: Campo): string {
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
      next: () => this.router.navigate(['/admin']), // CA-1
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

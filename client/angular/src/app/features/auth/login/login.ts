import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { INSTITUTION } from '../../../core/institution';
import { ROLE_LABELS, type User } from '../../../core/user.model';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly institution = INSTITUTION;
  protected readonly roleLabels = ROLE_LABELS;

  protected usernameInput = '';
  protected passwordInput = '';
  protected showPassword = false;
  protected busy = false;
  protected errorMessage = '';

  protected async onLoginSubmit(): Promise<void> {
    if (this.busy) return;
    this.errorMessage = '';
    if (!this.usernameInput.trim() || !this.passwordInput) {
      this.errorMessage = 'Escribe tu usuario y contraseña.'; return;
    }
    this.busy = true;
    try {
      if (await this.auth.login(this.usernameInput, this.passwordInput)) this.navigatePostLogin();
      else this.errorMessage = 'Usuario o contraseña incorrectos, o cuenta desactivada. Revisa tus datos.';
    } catch { this.errorMessage = 'No se pudo iniciar sesión. Revisa que el navegador permita guardar datos locales.'; }
    finally { this.busy = false; }
  }

  private navigatePostLogin(): void {
    if (this.auth.isAdmin()) {
      void this.router.navigate(['/admin']);
    } else if (this.auth.isDocente()) {
      void this.router.navigate(['/docente']);
    } else if (this.auth.isEstudiante()) {
      void this.router.navigate(['/estudiante']);
    } else if (this.auth.isPadre()) {
      void this.router.navigate(['/padre']);
    } else {
      void this.router.navigate(['/inicio']);
    }
  }
}

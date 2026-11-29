import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';

@Component({ selector: 'app-login-modal', imports: [FormsModule], templateUrl: './login-modal.component.html' })
export class LoginModalComponent {
  private readonly auth = inject(AuthService);
  readonly language = inject(LanguageService);
  readonly closed = output<void>();
  readonly loading = signal(false);
  readonly error = signal('');
  readonly credentials = { login: '', passwd: '' };

  submit(): void {
    this.error.set('');
    if (!this.credentials.login.trim() || !this.credentials.passwd) {
      this.error.set(this.language.text('loginRequired'));
      return;
    }
    this.loading.set(true);
    this.auth.login(this.credentials).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => this.closed.emit(),
      error: error => {
        const code = error.error?.error;
        const key = code === 'INVALID_CREDENTIALS' ? 'invalidCredentials' : code === 'USER_DISABLED' ? 'userDisabled' : 'loginFailed';
        this.error.set(this.language.text(key));
      }
    });
  }
}

import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthorValidationPayload } from '../../core/models/library.models';
import { AuthorsService } from '../../core/services/authors.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-authors-form',
  templateUrl: './authors-form.component.html',
  styleUrl: './authors-form.component.css'
})
export class AuthorsFormComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(AuthorsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cancelled = output<void>();
  readonly name = signal('');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  validate(event: Event): void {
    event.preventDefault();
    if (this.saving()) return;
    const nombre = this.name().trim();
    this.error.set('');
    this.success.set('');
    if (!nombre) {
      this.error.set(this.language.text('authorNameRequired'));
      return;
    }
    const payload: AuthorValidationPayload = { nombre };
    this.saving.set(true);
    this.service.validate(payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: response => {
        this.success.set(response.mensaje || this.language.text('authorValid'));
        this.saving.set(false);
      },
      error: (error: unknown) => {
        this.error.set(this.backendMessage(error));
        this.saving.set(false);
      }
    });
  }

  cancel(): void {
    if (this.saving()) return;
    this.name.set('');
    this.error.set('');
    this.success.set('');
    this.cancelled.emit();
  }

  private backendMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { mensaje?: unknown; message?: unknown; detail?: unknown };
      const message = body.mensaje ?? body.message ?? body.detail;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text('authorValidationFailed');
  }
}
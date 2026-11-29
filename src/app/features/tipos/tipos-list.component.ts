import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { PageResponse, TipoPayload, TipoRecord } from '../../core/models/library.models';
import { TiposService } from '../../core/services/tipos.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

type TipoAction = 'create' | 'update' | 'deactivate' | 'reactivate';

@Component({
  selector: 'app-tipos-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './tipos-list.component.html',
  styleUrl: './tipos-list.component.css'
})
export class TiposListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(TiposService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly nameInput = signal('');
  readonly appliedName = signal('');
  readonly statusFilter = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<TipoRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly formOpen = signal(false);
  readonly editingType = signal<TipoRecord | null>(null);
  readonly formName = signal('');
  readonly formNeedsDocument = signal(false);
  readonly formError = signal('');

  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<TipoAction | null>(null);
  readonly confirmationTarget = signal<TipoRecord | null>(null);

  constructor() {
    this.load(0);
  }

  search(event: Event): void {
    event.preventDefault();
    this.appliedName.set(this.nameInput().trim());
    this.load(0);
  }

  changeStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
    this.load(0);
  }

  previousPage(): void {
    if (this.page() > 0) this.load(this.page() - 1);
  }

  nextPage(): void {
    const data = this.result();
    if (data && !data.last) this.load(this.page() + 1);
  }

  openCreate(): void {
    this.editingType.set(null);
    this.formName.set('');
    this.formNeedsDocument.set(false);
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(tipo: TipoRecord): void {
    this.editingType.set(tipo);
    this.formName.set(tipo.nombre);
    this.formNeedsDocument.set(tipo.sw === 1);
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm(): void {
    if (this.confirmationBusy()) return;
    this.formOpen.set(false);
    this.formError.set('');
  }

  requestSaveConfirmation(event: Event): void {
    event.preventDefault();
    const name = this.formName().trim();
    if (!name) {
      this.formError.set(this.language.text('typesNameRequired'));
      return;
    }
    if (name.length > 40) {
      this.formError.set(this.language.text('typesNameTooLong'));
      return;
    }
    this.formError.set('');
    this.confirmationAction.set(this.editingType() ? 'update' : 'create');
    this.confirmationTarget.set(this.editingType());
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestStatusChange(tipo: TipoRecord): void {
    this.confirmationAction.set(tipo.estado === 1 ? 'deactivate' : 'reactivate');
    this.confirmationTarget.set(tipo);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessage(): string {
    switch (this.confirmationAction()) {
      case 'create': return this.language.text('typesConfirmCreate');
      case 'update': return this.language.text('typesConfirmUpdate');
      case 'deactivate': return this.language.text('typesConfirmDeactivate');
      case 'reactivate': return this.language.text('typesConfirmReactivate');
      default: return '';
    }
  }

  confirmationDetail(): string {
    return this.confirmationTarget()?.nombre ?? '';
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.resetConfirmation();
  }

  confirmPendingAction(): void {
    const action = this.confirmationAction();
    const target = this.confirmationTarget();
    if (!action || this.confirmationBusy()) return;

    let request: Observable<TipoRecord>;
    if (action === 'create') {
      request = this.service.create(this.formPayload());
    } else if (action === 'update' && target) {
      request = this.service.update(target.codtipo, this.formPayload());
    } else if ((action === 'deactivate' || action === 'reactivate') && target) {
      request = this.service.changeStatus(target.codtipo, action === 'deactivate' ? 0 : 1);
    } else {
      return;
    }

    this.confirmationBusy.set(true);
    this.confirmationError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        const pageToLoad = action === 'create' ? 0 : this.page();
        this.formOpen.set(false);
        this.resetConfirmation();
        this.load(pageToLoad);
      },
      error: () => {
        this.confirmationError.set(this.language.text('typesActionError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  cancelForm(): void {
    this.closeForm();
  }

  private formPayload(): TipoPayload {
    return { nombre: this.formName().trim(), sw: this.formNeedsDocument() ? 1 : 0 };
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');
    this.listRequest = this.service.list(
      { nombre: this.appliedName(), estado: this.statusFilter() },
      page,
      10
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
          this.load(Math.max(data.totalPages - 1, 0));
          return;
        }
        this.result.set(data);
        this.page.set(data.number);
        this.loading.set(false);
      },
      error: () => {
        this.result.set(null);
        this.loading.set(false);
        this.loadError.set(this.language.text('typesLoadError'));
      }
    });
  }

  private resetConfirmation(): void {
    this.confirmationOpen.set(false);
    this.confirmationBusy.set(false);
    this.confirmationError.set('');
    this.confirmationAction.set(null);
    this.confirmationTarget.set(null);
  }
}

import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { EditorialPayload, EditorialRecord, PageResponse } from '../../core/models/library.models';
import { EditorialesService } from '../../core/services/editoriales.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

type EditorialAction = 'create' | 'update' | 'deactivate' | 'reactivate';

@Component({
  selector: 'app-editoriales-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './editoriales-list.component.html',
  styleUrl: './editoriales-list.component.css'
})
export class EditorialesListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(EditorialesService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly nameInput = signal('');
  readonly appliedName = signal('');
  readonly statusFilter = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<EditorialRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly formOpen = signal(false);
  readonly editingEditorial = signal<EditorialRecord | null>(null);
  readonly formName = signal('');
  readonly formError = signal('');

  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<EditorialAction | null>(null);
  readonly confirmationTarget = signal<EditorialRecord | null>(null);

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

  refresh(): void {
    this.nameInput.set(this.appliedName());
    this.load(this.page());
  }

  previousPage(): void {
    if (this.page() > 0) this.load(this.page() - 1);
  }

  nextPage(): void {
    const data = this.result();
    if (data && !data.last) this.load(this.page() + 1);
  }

  openCreate(): void {
    this.editingEditorial.set(null);
    this.formName.set('');
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(editorial: EditorialRecord): void {
    this.editingEditorial.set(editorial);
    this.formName.set(editorial.nombre);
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
      this.formError.set(this.language.text('editorialsNameRequired'));
      return;
    }
    if (name.length > 40) {
      this.formError.set(this.language.text('editorialsNameTooLong'));
      return;
    }
    this.formError.set('');
    this.confirmationAction.set(this.editingEditorial() ? 'update' : 'create');
    this.confirmationTarget.set(this.editingEditorial());
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestStatusChange(editorial: EditorialRecord): void {
    this.confirmationAction.set(editorial.estado === 1 ? 'deactivate' : 'reactivate');
    this.confirmationTarget.set(editorial);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessage(): string {
    switch (this.confirmationAction()) {
      case 'create': return this.language.text('editorialsConfirmCreate');
      case 'update': return this.language.text('editorialsConfirmUpdate');
      case 'deactivate': return this.language.text('editorialsConfirmDeactivate');
      case 'reactivate': return this.language.text('editorialsConfirmReactivate');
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

    let request: Observable<EditorialRecord>;
    if (action === 'create') {
      const payload: EditorialPayload = { nombre: this.formName().trim() };
      request = this.service.create(payload);
    } else if (action === 'update' && target) {
      const payload: EditorialPayload = { nombre: this.formName().trim() };
      request = this.service.update(target.code, payload);
    } else if ((action === 'deactivate' || action === 'reactivate') && target) {
      request = this.service.changeStatus(target.code, action === 'deactivate' ? 0 : 1);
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
        this.confirmationError.set(this.language.text('editorialsActionError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  cancelForm(): void {
    this.closeForm();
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
        this.loadError.set(this.language.text('editorialsLoadError'));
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

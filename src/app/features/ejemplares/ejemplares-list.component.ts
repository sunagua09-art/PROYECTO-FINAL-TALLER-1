import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { EjemplarPayload, EjemplarRecord, PageResponse, TextoRecord } from '../../core/models/library.models';
import { EjemplaresService } from '../../core/services/ejemplares.service';
import { TextosService } from '../../core/services/textos.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

type EjemplarAction = 'create' | 'update' | 'deactivate' | 'reactivate';
type TextOption = Pick<TextoRecord, 'codt' | 'titulo' | 'isbn'>;

@Component({
  selector: 'app-ejemplares-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './ejemplares-list.component.html',
  styleUrl: './ejemplares-list.component.css'
})
export class EjemplaresListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(EjemplaresService);
  private readonly textos = inject(TextosService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;
  private textRequest?: Subscription;

  readonly filterInput = signal('');
  readonly appliedFilter = signal('');
  readonly statusFilter = signal('');
  readonly availabilityFilter = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<EjemplarRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly formOpen = signal(false);
  readonly editing = signal<EjemplarRecord | null>(null);
  readonly formCodt = signal('');
  readonly formDisponible = signal('1');
  readonly formError = signal('');
  readonly textFilter = signal('');
  readonly textOptions = signal<TextOption[]>([]);
  readonly textsLoading = signal(false);
  readonly textsError = signal('');

  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<EjemplarAction | null>(null);
  readonly confirmationTarget = signal<EjemplarRecord | null>(null);

  constructor() {
    this.load(0);
  }

  search(event: Event): void {
    event.preventDefault();
    this.appliedFilter.set(this.filterInput().trim());
    this.load(0);
  }

  changeFilter(event: Event, kind: 'status' | 'availability'): void {
    const value = (event.target as HTMLSelectElement).value;
    if (kind === 'status') this.statusFilter.set(value);
    else this.availabilityFilter.set(value);
    this.load(0);
  }

  refresh(): void {
    this.filterInput.set(this.appliedFilter());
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
    this.editing.set(null);
    this.formCodt.set('');
    this.formDisponible.set('1');
    this.textFilter.set('');
    this.formError.set('');
    this.textOptions.set([]);
    this.textsError.set('');
    this.formOpen.set(true);
    this.loadTextOptions('');
  }

  openEdit(item: EjemplarRecord): void {
    this.editing.set(item);
    this.formCodt.set(String(item.codt));
    this.formDisponible.set(String(item.disponible));
    this.textFilter.set(item.titulo);
    this.formError.set('');
    this.textsError.set('');
    this.textOptions.set([{ codt: item.codt, titulo: item.titulo, isbn: item.isbn }]);
    this.formOpen.set(true);
  }

  closeForm(): void {
    if (this.confirmationBusy()) return;
    this.textRequest?.unsubscribe();
    this.formOpen.set(false);
    this.formError.set('');
  }

  searchTexts(event: Event): void {
    event.preventDefault();
    this.loadTextOptions(this.textFilter().trim());
  }

  requestSaveConfirmation(event: Event): void {
    event.preventDefault();
    const codt = Number(this.formCodt());
    if (!Number.isInteger(codt) || codt < 1) {
      this.formError.set(this.language.text('copiesTextRequired'));
      return;
    }
    if (this.formDisponible() !== '0' && this.formDisponible() !== '1') {
      this.formError.set(this.language.text('copiesAvailabilityRequired'));
      return;
    }
    this.formError.set('');
    this.confirmationAction.set(this.editing() ? 'update' : 'create');
    this.confirmationTarget.set(this.editing());
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestStatusChange(item: EjemplarRecord): void {
    this.confirmationAction.set(item.estado === 1 ? 'deactivate' : 'reactivate');
    this.confirmationTarget.set(item);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessageKey(): string {
    switch (this.confirmationAction()) {
      case 'create': return 'copiesConfirmCreate';
      case 'update': return 'copiesConfirmUpdate';
      case 'deactivate': return 'copiesConfirmDeactivate';
      case 'reactivate': return 'copiesConfirmReactivate';
      default: return '';
    }
  }

  confirmationDetail(): string {
    const item = this.confirmationTarget();
    if (item) return `#${item.codinv} · ${item.titulo}`;
    return this.selectedTextLabel();
  }

  confirmationAcceptKey(): string {
    return this.confirmationAction() === 'deactivate' ? 'copiesDeactivate'
      : this.confirmationAction() === 'reactivate' ? 'copiesReactivate' : 'copiesConfirmAccept';
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.resetConfirmation();
  }

  confirmPendingAction(): void {
    const action = this.confirmationAction();
    const target = this.confirmationTarget();
    if (!action || this.confirmationBusy()) return;

    let request: Observable<EjemplarRecord>;
    if (action === 'create' || action === 'update') {
      const payload: EjemplarPayload = {
        codt: Number(this.formCodt()),
        disponible: Number(this.formDisponible()) as 0 | 1
      };
      if (action === 'create') request = this.service.create(payload);
      else if (target) request = this.service.update(target.codinv, payload);
      else return;
    } else if (target) {
      request = this.service.changeStatus(target.codinv, action === 'deactivate' ? 0 : 1);
    } else return;

    this.confirmationBusy.set(true);
    this.confirmationError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.formOpen.set(false);
        this.resetConfirmation();
        this.load(0);
      },
      error: () => {
        this.confirmationError.set(this.language.text('copiesActionError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  loadTextOptions(filter: string): void {
    this.textRequest?.unsubscribe();
    this.textsLoading.set(true);
    this.textsError.set('');
    this.textRequest = this.textos.list(filter, 0, 100)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: page => {
          const selectedId = Number(this.formCodt());
          const selected = this.textOptions().find(item => item.codt === selectedId);
          const options = page.content.map(({ codt, titulo, isbn }) => ({ codt, titulo, isbn }));
          if (selected && !options.some(item => item.codt === selected.codt)) options.unshift(selected);
          this.textOptions.set(options);
          this.textsLoading.set(false);
        },
        error: () => {
          this.textsError.set(this.language.text('copiesTextsError'));
          this.textsLoading.set(false);
        }
      });
  }

  private selectedTextLabel(): string {
    const selected = this.textOptions().find(item => item.codt === Number(this.formCodt()));
    return selected ? `${selected.titulo} (#${selected.codt})` : '';
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');
    this.listRequest = this.service.list({
      filtro: this.appliedFilter(),
      estado: this.statusFilter(),
      disponible: this.availabilityFilter()
    }, page).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        this.result.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.result.set(null);
        this.loadError.set(this.language.text('copiesLoadError'));
        this.loading.set(false);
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

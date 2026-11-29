import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { AutorPayload, AutorRecord, PageResponse } from '../../core/models/library.models';
import { AutoresService } from '../../core/services/autores.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

type AutorAction = 'create' | 'update' | 'deactivate' | 'reactivate';

@Component({
  selector: 'app-autores-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './autores-list.component.html',
  styleUrl: './autores-list.component.css'
})
export class AutoresListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(AutoresService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly filterInput = signal('');
  readonly appliedFilter = signal('');
  readonly statusFilter = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<AutorRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly formOpen = signal(false);
  readonly editingAuthor = signal<AutorRecord | null>(null);
  readonly formName = signal('');
  readonly formPaternalSurname = signal('');
  readonly formMaternalSurname = signal('');
  readonly formGender = signal<'' | 'M' | 'F'>('');
  readonly formError = signal('');

  readonly detailAuthor = signal<AutorRecord | null>(null);
  readonly detailError = signal('');

  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<AutorAction | null>(null);
  readonly confirmationTarget = signal<AutorRecord | null>(null);

  constructor() {
    this.load(0);
  }

  search(event: Event): void {
    event.preventDefault();
    this.appliedFilter.set(this.filterInput().trim());
    this.load(0);
  }

  changeStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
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
    this.editingAuthor.set(null);
    this.formName.set('');
    this.formPaternalSurname.set('');
    this.formMaternalSurname.set('');
    this.formGender.set('');
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(author: AutorRecord): void {
    this.editingAuthor.set(author);
    this.formName.set(author.nombre);
    this.formPaternalSurname.set(author.ap ?? '');
    this.formMaternalSurname.set(author.am ?? '');
    this.formGender.set(author.genero === 'M' || author.genero === 'F' ? author.genero : '');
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
    const nombre = this.formName().trim();
    const ap = this.formPaternalSurname().trim();
    const am = this.formMaternalSurname().trim();
    if (!nombre) {
      this.formError.set(this.language.text('authorsRequiredName'));
      return;
    }
    if (nombre.length > 60) {
      this.formError.set(this.language.text('authorsNameTooLong'));
      return;
    }
    if (ap.length > 40 || am.length > 40) {
      this.formError.set(this.language.text('authorsSurnameTooLong'));
      return;
    }
    this.formError.set('');
    this.confirmationAction.set(this.editingAuthor() ? 'update' : 'create');
    this.confirmationTarget.set(this.editingAuthor());
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestStatusChange(author: AutorRecord): void {
    this.confirmationAction.set(author.estado === 1 ? 'deactivate' : 'reactivate');
    this.confirmationTarget.set(author);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessage(): string {
    switch (this.confirmationAction()) {
      case 'create': return this.language.text('authorsConfirmCreate');
      case 'update': return this.language.text('authorsConfirmUpdate');
      case 'deactivate': return this.language.text('authorsConfirmDeactivate');
      case 'reactivate': return this.language.text('authorsConfirmReactivate');
      default: return '';
    }
  }

  confirmationDetail(): string {
    const author = this.confirmationTarget();
    return author ? this.fullName(author) : '';
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.resetConfirmation();
  }

  confirmPendingAction(): void {
    const action = this.confirmationAction();
    const target = this.confirmationTarget();
    if (!action || this.confirmationBusy()) return;

    const payload = this.formPayload();
    let request: Observable<AutorRecord>;
    if (action === 'create') {
      request = this.service.create(payload);
    } else if (action === 'update' && target) {
      request = this.service.update(target.coda, payload);
    } else if ((action === 'deactivate' || action === 'reactivate') && target) {
      request = this.service.changeStatus(target.coda, action === 'deactivate' ? 0 : 1);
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
        this.confirmationError.set(this.language.text('authorsActionError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  openDetails(author: AutorRecord): void {
    this.detailError.set('');
    this.detailAuthor.set(author);
  }

  closeDetails(): void {
    this.detailAuthor.set(null);
    this.detailError.set('');
  }

  printDetails(): void {
    const author = this.detailAuthor();
    if (!author) return;
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (!popup) {
      this.detailError.set(this.language.text('authorsPrintBlocked'));
      return;
    }

    const printDocument = popup.document;
    printDocument.open();
    printDocument.write('<!doctype html><html><head><meta charset="utf-8"><title></title><style>body{font:15px Arial,sans-serif;color:#24303a;margin:36px}h1{font-size:24px;margin:0 0 6px}.date{color:#66717c;margin:0 0 24px}.author-data{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;border-top:1px solid #ccd5da}.author-data div{padding:11px 0;border-bottom:1px solid #e2e7ea}.author-data dt{font-size:12px;font-weight:bold;color:#58656e;margin-bottom:5px}.author-data dd{margin:0;overflow-wrap:anywhere}@media print{body{margin:18mm}}</style></head><body></body></html>');
    printDocument.close();
    printDocument.title = this.fullName(author);

    const heading = printDocument.createElement('h1');
    heading.textContent = this.fullName(author);
    printDocument.body.appendChild(heading);
    const date = printDocument.createElement('p');
    date.className = 'date';
    date.textContent = this.language.text('authorsPrintDate') + ': ' + new Date().toLocaleString();
    printDocument.body.appendChild(date);

    const fields: Array<[string, string]> = [
      [this.language.text('peopleCode'), String(author.coda)],
      [this.language.text('authorsName'), author.nombre],
      [this.language.text('authorsPaternalSurname'), author.ap || this.language.text('authorsValueMissing')],
      [this.language.text('authorsMaternalSurname'), author.am || this.language.text('authorsValueMissing')],
      [this.language.text('authorsGender'), this.genderLabel(author.genero)],
      [this.language.text('authorsStatus'), this.language.text(author.estado === 1 ? 'peopleActive' : 'peopleInactive')]
    ];
    const list = printDocument.createElement('dl');
    list.className = 'author-data';
    for (const [label, value] of fields) {
      const cell = printDocument.createElement('div');
      const term = printDocument.createElement('dt');
      term.textContent = label;
      const description = printDocument.createElement('dd');
      description.textContent = value;
      cell.append(term, description);
      list.appendChild(cell);
    }
    printDocument.body.appendChild(list);

    popup.focus();
    popup.onafterprint = () => popup.close();
    popup.print();
  }

  fullName(author: AutorRecord): string {
    return [author.ap, author.am, author.nombre].filter(value => !!value?.trim()).join(' ');
  }

  genderLabel(gender: string | null): string {
    if (gender === 'M') return this.language.text('genderMale');
    if (gender === 'F') return this.language.text('genderFemale');
    return this.language.text('authorsGenderUnspecified');
  }

  private formPayload(): AutorPayload {
    const gender = this.formGender();
    return {
      nombre: this.formName().trim(),
      ap: this.formPaternalSurname().trim() || null,
      am: this.formMaternalSurname().trim() || null,
      genero: gender === 'M' || gender === 'F' ? gender : null
    };
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');
    this.listRequest = this.service.list(
      { filtro: this.appliedFilter(), estado: this.statusFilter() },
      page,
      15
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
        this.loadError.set(this.language.text('authorsLoadError'));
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

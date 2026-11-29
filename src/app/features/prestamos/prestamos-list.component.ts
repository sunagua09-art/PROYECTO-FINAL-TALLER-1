import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';
import {
  EjemplarDisponiblePrestamo,
  EstudiantePrestamo,
  PageResponse,
  PrestamoDetalle,
  PrestamoPayload,
  PrestamoRecord
} from '../../core/models/library.models';
import { PrestamosService } from '../../core/services/prestamos.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

type LoanAction = 'create' | 'cancel';

@Component({
  selector: 'app-prestamos-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './prestamos-list.component.html',
  styleUrl: './prestamos-list.component.css'
})
export class PrestamosListComponent implements OnInit {
  readonly language = inject(LanguageService);
  private readonly service = inject(PrestamosService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly fechaDesde = signal('');
  readonly fechaHasta = signal('');
  readonly estudianteFiltro = signal('');
  readonly estadoFiltro = signal('1');
  readonly page = signal(0);
  readonly result = signal<PageResponse<PrestamoRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly detail = signal<PrestamoDetalle | null>(null);
  readonly detailError = signal('');
  readonly detailLoading = signal(false);

  readonly formOpen = signal(false);
  readonly autoOpenCreate = input(false);
  readonly students = signal<EstudiantePrestamo[]>([]);
  readonly studentSearch = signal('');
  readonly selectedCi = signal<number | null>(null);
  readonly copies = signal<EjemplarDisponiblePrestamo[]>([]);
  readonly copySearch = signal('');
  readonly copyRows = signal<(number | null)[]>([null]);
  readonly transactionDate = signal('');
  readonly startDate = signal('');
  readonly dueDate = signal('');
  readonly loanType = signal<1 | 2>(1);
  readonly formLoading = signal(false);
  readonly formError = signal('');

  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<LoanAction | null>(null);
  readonly confirmationTarget = signal<PrestamoRecord | null>(null);

  constructor() { this.load(0); }

  ngOnInit(): void {
    if (this.autoOpenCreate()) this.openCreate();
  }

  search(event: Event): void { event.preventDefault(); this.load(0); }
  changeStatus(event: Event): void { this.estadoFiltro.set((event.target as HTMLSelectElement).value); this.load(0); }
  refresh(): void { this.load(this.page()); }

  previousPage(): void { if (this.page() > 0) this.load(this.page() - 1); }
  nextPage(): void { const data = this.result(); if (data && !data.last) this.load(this.page() + 1); }

  openCreate(): void {
    const today = this.today();
    this.transactionDate.set(today);
    this.startDate.set(today);
    this.dueDate.set(this.addDays(today, 14));
    this.loanType.set(1);
    this.studentSearch.set('');
    this.selectedCi.set(null);
    this.copySearch.set('');
    this.copyRows.set([null]);
    this.formError.set('');
    this.formOpen.set(true);
    this.searchStudents();
    this.searchCopies();
  }

  closeCreate(): void { if (!this.confirmationBusy()) { this.formOpen.set(false); this.formError.set(''); } }

  searchStudents(): void {
    this.service.students(this.studentSearch()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: students => this.students.set(students),
      error: error => this.formError.set(this.backendMessage(error, 'loansLoadError'))
    });
  }

  searchCopies(): void {
    this.service.availableCopies(this.copySearch()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: copies => this.copies.set(copies),
      error: error => this.formError.set(this.backendMessage(error, 'loansLoadError'))
    });
  }

  selectStudent(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedCi.set(value ? Number(value) : null);
  }

  selectLoanType(event: Event): void {
    this.loanType.set(Number((event.target as HTMLSelectElement).value) === 2 ? 2 : 1);
  }

  addCopyRow(): void { this.copyRows.update(rows => [...rows, null]); }
  removeCopyRow(index: number): void {
    this.copyRows.update(rows => rows.length <= 1 ? rows : rows.filter((_, i) => i !== index));
  }
  selectCopy(index: number, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.copyRows.update(rows => rows.map((row, i) => i === index ? (value ? Number(value) : null) : row));
  }

  requestCreate(event: Event): void {
    event.preventDefault();
    const selectedCopies = this.copyRows().filter((value): value is number => value !== null);
    if (!this.selectedCi()) { this.formError.set(this.language.text('loansStudentRequired')); return; }
    if (!this.transactionDate() || !this.startDate() || !this.dueDate()) {
      this.formError.set(this.language.text('loansDateRequired')); return;
    }
    if (this.dueDate() < this.startDate()) { this.formError.set(this.language.text('loansDateRangeError')); return; }
    if (selectedCopies.length === 0 || selectedCopies.length !== this.copyRows().length) {
      this.formError.set(this.language.text('loansCopyRequired')); return;
    }
    if (new Set(selectedCopies).size !== selectedCopies.length) {
      this.formError.set(this.language.text('loansDuplicateCopy')); return;
    }
    this.formError.set('');
    this.confirmationTarget.set(null);
    this.confirmationAction.set('create');
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestCancel(loan: PrestamoRecord): void {
    this.confirmationTarget.set(loan);
    this.confirmationAction.set('cancel');
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessage(): string {
    return this.confirmationAction() === 'create'
      ? this.language.text('loansConfirmCreate')
      : this.language.text('loansConfirmCancel');
  }

  confirmationDetail(): string {
    const target = this.confirmationTarget();
    return target ? `${this.language.text('loansCode')} ${target.codp} · ${target.estudiante}` : '';
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.resetConfirmation();
  }

  confirmAction(): void {
    const action = this.confirmationAction();
    const target = this.confirmationTarget();
    if (!action || this.confirmationBusy()) return;
    let request: Observable<unknown>;
    if (action === 'create') request = this.service.create(this.payload());
    else if (target) request = this.service.cancel(target.codp);
    else return;

    this.confirmationBusy.set(true);
    this.confirmationError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.formOpen.set(false);
        if (target && this.detail()?.prestamo.codp === target.codp) this.detail.set(null);
        const pageToLoad = action === 'create' ? 0 : this.page();
        this.resetConfirmation();
        this.load(pageToLoad);
      },
      error: error => {
        this.confirmationError.set(this.backendMessage(error, 'loansActionError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  openDetail(loan: PrestamoRecord): void {
    this.loadDetail(loan, false);
  }

  openReceipt(loan: PrestamoRecord): void {
    this.loadDetail(loan, true);
  }

  private loadDetail(loan: PrestamoRecord, printAfterLoad: boolean): void {
    this.detailLoading.set(true);
    this.detailError.set('');
    this.service.detail(loan.codp).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: detail => { this.detail.set(detail); this.detailLoading.set(false); if (printAfterLoad) this.printReceipt(); },
      error: error => { this.detailError.set(this.backendMessage(error, 'loansLoadError')); this.detailLoading.set(false); }
    });
  }

  closeDetail(): void { this.detail.set(null); this.detailError.set(''); }

  printReceipt(): void {
    const info = this.detail();
    if (!info) return;
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (!popup) { this.detailError.set(this.language.text('loansPrintBlocked')); return; }
    popup.document.open();
    popup.document.write('<!doctype html><html><head><meta charset="utf-8"><title></title><style>body{font:15px Arial,sans-serif;color:#24303a;margin:36px}h1{font-size:23px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{text-align:left;padding:9px;border-bottom:1px solid #ddd}.meta{line-height:1.8}</style></head><body></body></html>');
    popup.document.close();
    popup.document.title = `${this.language.text('loansCode')} ${info.prestamo.codp}`;
    const title = popup.document.createElement('h1');
    title.textContent = this.language.text('loansReceipt');
    popup.document.body.appendChild(title);
    const meta = popup.document.createElement('p');
    meta.className = 'meta';
    meta.textContent = `${this.language.text('loansCode')}: ${info.prestamo.codp} · ${this.language.text('loansStudent')}: ${info.prestamo.estudiante} · ${this.language.text('loansDate')}: ${info.prestamo.fecha} · ${this.language.text('loansPeriod')}: ${info.prestamo.fini} – ${info.prestamo.ffin}`;
    popup.document.body.appendChild(meta);
    const table = popup.document.createElement('table');
    const head = popup.document.createElement('thead');
    const header = popup.document.createElement('tr');
    for (const label of [this.language.text('loansCode'), this.language.text('loansStudent'), this.language.text('loansStatus')]) {
      const cell = popup.document.createElement('th'); cell.textContent = label; header.appendChild(cell);
    }
    head.appendChild(header); table.appendChild(head);
    const body = popup.document.createElement('tbody');
    for (const copy of info.ejemplares) {
      const row = popup.document.createElement('tr');
      for (const value of [String(copy.codinv), copy.titulo, this.language.text(copy.estado === 1 ? 'loansPending' : 'loansReturned')]) {
        const cell = popup.document.createElement('td'); cell.textContent = value; row.appendChild(cell);
      }
      body.appendChild(row);
    }
    table.appendChild(body); popup.document.body.appendChild(table);
    popup.focus(); popup.onafterprint = () => popup.close(); popup.print();
  }

  typeLabel(type: number): string { return this.language.text(type === 2 ? 'loansRoom' : 'loansHome'); }

  private payload(): PrestamoPayload {
    return {
      ci: this.selectedCi()!, fecha: this.transactionDate(), fini: this.startDate(), ffin: this.dueDate(),
      tipopres: this.loanType(), codigosInventario: this.copyRows().filter((value): value is number => value !== null)
    };
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page); this.loading.set(true); this.loadError.set('');
    this.listRequest = this.service.list({
      fechaDesde: this.fechaDesde(), fechaHasta: this.fechaHasta(), estudiante: this.estudianteFiltro(), estado: this.estadoFiltro()
    }, page).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) { this.load(Math.max(data.totalPages - 1, 0)); return; }
        this.result.set(data); this.page.set(data.number); this.loading.set(false);
      },
      error: error => { this.result.set(null); this.loading.set(false); this.loadError.set(this.backendMessage(error, 'loansLoadError')); }
    });
  }

  private resetConfirmation(): void {
    this.confirmationOpen.set(false); this.confirmationBusy.set(false); this.confirmationError.set('');
    this.confirmationAction.set(null); this.confirmationTarget.set(null);
  }

  private backendMessage(error: unknown, fallbackKey: string): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { detail?: unknown; message?: unknown; mensaje?: unknown };
      const message = body.detail ?? body.message ?? body.mensaje;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text(fallbackKey);
  }

  private today(): string {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private addDays(iso: string, amount: number): string {
    const date = new Date(iso + 'T12:00:00'); date.setDate(date.getDate() + amount);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
}

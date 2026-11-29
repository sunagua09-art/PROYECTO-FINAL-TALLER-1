import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';
import { PageResponse, PrestamoDetalle, PrestamoRecord } from '../../core/models/library.models';
import { DevolucionesService } from '../../core/services/devoluciones.service';
import { PrestamosService } from '../../core/services/prestamos.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-devoluciones-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './devoluciones-list.component.html',
  styleUrl: './devoluciones-list.component.css'
})
export class DevolucionesListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(DevolucionesService);
  private readonly prestamos = inject(PrestamosService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly fechaDesde = signal('');
  readonly fechaHasta = signal('');
  readonly estudiante = signal('');
  readonly estado = signal('prestados');
  readonly codinv = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<PrestamoRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly detail = signal<PrestamoDetalle | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  readonly selectedCopies = signal<number[]>([]);
  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly saveError = signal('');

  constructor() { this.load(0); }

  search(event: Event): void { event.preventDefault(); this.load(0); }
  changeStatus(event: Event): void { this.estado.set((event.target as HTMLSelectElement).value); this.load(0); }
  refresh(): void { this.load(this.page()); }
  previousPage(): void { if (this.page() > 0) this.load(this.page() - 1); }
  nextPage(): void { const data = this.result(); if (data && !data.last) this.load(this.page() + 1); }

  openLoan(loan: PrestamoRecord): void {
    this.detailLoading.set(true); this.detailError.set(''); this.saveError.set(''); this.selectedCopies.set([]);
    this.prestamos.detail(loan.codp).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: detail => { this.detail.set(detail); this.detailLoading.set(false); },
      error: error => { this.detailError.set(this.backendMessage(error, 'loansLoadError')); this.detailLoading.set(false); }
    });
  }

  closeDetail(): void { this.detail.set(null); this.selectedCopies.set([]); this.detailError.set(''); }

  toggleCopy(codinv: number, event: Event): void {
    if (!((event.target as HTMLInputElement).checked)) {
      this.selectedCopies.update(values => values.filter(value => value !== codinv));
      return;
    }
    this.selectedCopies.update(values => values.includes(codinv) ? values : [...values, codinv]);
  }

  requestSave(): void {
    if (this.selectedCopies().length === 0) { this.saveError.set(this.language.text('returnsNothingSelected')); return; }
    this.saveError.set(''); this.confirmationError.set(''); this.confirmationOpen.set(true);
  }

  cancelConfirmation(): void { if (!this.confirmationBusy()) this.confirmationOpen.set(false); }

  confirmReturn(): void {
    const current = this.detail();
    if (!current || this.confirmationBusy()) return;
    this.confirmationBusy.set(true); this.confirmationError.set('');
    const request: Observable<unknown> = this.service.register(current.prestamo.codp, this.selectedCopies());
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.confirmationOpen.set(false); this.confirmationBusy.set(false); this.selectedCopies.set([]);
        this.openLoan(current.prestamo); this.load(this.page());
      },
      error: error => { this.confirmationError.set(this.backendMessage(error, 'returnsActionError')); this.confirmationBusy.set(false); }
    });
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe(); this.page.set(page); this.loading.set(true); this.loadError.set('');
    this.listRequest = this.service.loans({ fechaDesde: this.fechaDesde(), fechaHasta: this.fechaHasta(),
      estudiante: this.estudiante(), estado: this.estado(), codinv: this.codinv() }, page)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) { this.load(Math.max(data.totalPages - 1, 0)); return; }
          this.result.set(data); this.page.set(data.number); this.loading.set(false);
        },
        error: error => { this.result.set(null); this.loading.set(false); this.loadError.set(this.backendMessage(error, 'loansLoadError')); }
      });
  }

  private backendMessage(error: unknown, fallbackKey: string): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { detail?: unknown; message?: unknown; mensaje?: unknown };
      const message = body.detail ?? body.message ?? body.mensaje;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text(fallbackKey);
  }
}

import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DevolucionDetalle, DevolucionRecord, PageResponse } from '../../core/models/library.models';
import { DevolucionesService } from '../../core/services/devoluciones.service';
import { LanguageService } from '../../core/services/language.service';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-anulacion-devoluciones',
  imports: [ConfirmationDialogComponent],
  templateUrl: './anulacion-devoluciones.component.html',
  styleUrl: './devoluciones-list.component.css'
})
export class AnulacionDevolucionesComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(DevolucionesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly fechaDesde = signal('');
  readonly fechaHasta = signal('');
  readonly estudiante = signal('');
  readonly estado = signal('1');
  readonly page = signal(0);
  readonly result = signal<PageResponse<DevolucionRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly detail = signal<DevolucionDetalle | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  readonly target = signal<DevolucionRecord | null>(null);
  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');

  constructor() { this.load(0); }

  search(event: Event): void { event.preventDefault(); this.load(0); }
  changeStatus(event: Event): void { this.estado.set((event.target as HTMLSelectElement).value); this.load(0); }
  refresh(): void { this.load(this.page()); }
  previousPage(): void { if (this.page() > 0) this.load(this.page() - 1); }
  nextPage(): void { const data = this.result(); if (data && !data.last) this.load(this.page() + 1); }

  openDetail(record: DevolucionRecord): void {
    this.detailLoading.set(true);
    this.detailError.set('');
    this.service.detail(record.codd).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: detail => { this.detail.set(detail); this.detailLoading.set(false); },
      error: error => { this.detailError.set(this.backendMessage(error, 'loansLoadError')); this.detailLoading.set(false); }
    });
  }

  requestAnnul(record: DevolucionRecord): void {
    if (record.estado !== 1) return;
    this.target.set(record);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.confirmationOpen.set(false);
    this.target.set(null);
    this.confirmationError.set('');
  }

  confirmAnnul(): void {
    const target = this.target();
    if (!target || target.estado !== 1 || this.confirmationBusy()) return;
    this.confirmationBusy.set(true);
    this.confirmationError.set('');
    this.service.annul(target.codd).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.confirmationOpen.set(false);
        this.confirmationBusy.set(false);
        this.target.set(null);
        this.load(this.page());
        if (this.detail()?.devolucion.codd === target.codd) this.openDetail({ ...target, estado: 0 });
      },
      error: error => {
        this.confirmationError.set(this.backendMessage(error, 'returnsAnnulError'));
        this.confirmationBusy.set(false);
      }
    });
  }

  closeDetail(): void { this.detail.set(null); this.detailError.set(''); }

  private load(page: number): void {
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');
    this.service.list({ fechaDesde: this.fechaDesde(), fechaHasta: this.fechaHasta(),
      estudiante: this.estudiante(), estado: this.estado() }, page)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) { this.load(Math.max(data.totalPages - 1, 0)); return; }
          this.result.set(data);
          this.page.set(data.number);
          this.loading.set(false);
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

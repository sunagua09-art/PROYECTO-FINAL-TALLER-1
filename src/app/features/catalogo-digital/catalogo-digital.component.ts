import { computed, Component, DestroyRef, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { CatalogoDigitalResultado, PageResponse } from '../../core/models/library.models';
import { CatalogoDigitalFiltro, CatalogoDigitalService } from '../../core/services/catalogo-digital.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-catalogo-digital',
  templateUrl: './catalogo-digital.component.html',
  styleUrl: './catalogo-digital.component.css'
})
export class CatalogoDigitalComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(CatalogoDigitalService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private optionsRequest?: Subscription;
  private searchRequest?: Subscription;

  readonly opciones = signal({ areas: [], editoriales: [], tipos: [] } as import('../../core/models/library.models').CatalogoDigitalOpciones);
  readonly opcionesLoading = signal(false);
  readonly opcionesError = signal('');
  readonly tituloInput = signal('');
  readonly autorInput = signal('');
  readonly codaInput = signal<number | null>(null);
  readonly codeInput = signal<number | null>(null);
  readonly codtipoInput = signal<number | null>(null);
  readonly appliedFilter = signal<CatalogoDigitalFiltro>({ titulo: '', autor: '', coda: null, code: null, codtipo: null });
  readonly page = signal(0);
  readonly resultados = signal<PageResponse<CatalogoDigitalResultado> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly selected = signal<CatalogoDigitalResultado | null>(null);
  readonly viewerUrl = computed(() => {
    const result = this.selected();
    if (!result || !/^\/mobile\/files\/textos\/[A-Za-z0-9._-]+$/.test(result.url)) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl('http://localhost:8080' + result.url);
  });

  constructor() {
    this.loadOptions();
    this.buscar(0);
  }

  submitSearch(event: Event): void {
    event.preventDefault();
    this.appliedFilter.set({
      titulo: this.tituloInput().trim(),
      autor: this.autorInput().trim(),
      coda: this.codaInput(),
      code: this.codeInput(),
      codtipo: this.codtipoInput()
    });
    this.buscar(0);
  }

  selectOption(field: 'coda' | 'code' | 'codtipo', event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    const value = raw ? Number(raw) : null;
    if (field === 'coda') this.codaInput.set(value);
    else if (field === 'code') this.codeInput.set(value);
    else this.codtipoInput.set(value);
  }

  changePage(direction: -1 | 1): void {
    const data = this.resultados();
    if (!data) return;
    if (direction < 0 && !data.first) this.buscar(this.page() - 1);
    if (direction > 0 && !data.last) this.buscar(this.page() + 1);
  }

  verResultado(result: CatalogoDigitalResultado): void { this.selected.set(result); }
  volverResultados(): void { this.selected.set(null); }

  private loadOptions(): void {
    this.optionsRequest?.unsubscribe();
    this.opcionesLoading.set(true);
    this.opcionesError.set('');
    this.optionsRequest = this.service.opciones()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: options => { this.opciones.set(options); this.opcionesLoading.set(false); },
        error: () => {
          this.opciones.set({ areas: [], editoriales: [], tipos: [] });
          this.opcionesLoading.set(false);
          this.opcionesError.set(this.language.text('digitalCatalogOptionsError'));
        }
      });
  }

  private buscar(page: number): void {
    this.searchRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.error.set('');
    this.searchRequest = this.service.buscar(this.appliedFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.buscar(Math.max(data.totalPages - 1, 0));
            return;
          }
          this.resultados.set(data);
          this.page.set(data.number);
          this.loading.set(false);
        },
        error: () => {
          this.resultados.set(null);
          this.loading.set(false);
          this.error.set(this.language.text('digitalCatalogSearchError'));
        }
      });
  }
}

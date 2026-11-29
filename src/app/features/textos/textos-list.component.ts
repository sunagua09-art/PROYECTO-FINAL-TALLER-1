import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subscription, forkJoin, of } from 'rxjs';
import { expand, map, reduce, switchMap, tap } from 'rxjs/operators';
import {
  AreaRecord, AutorRecord, EditorialRecord, PageResponse, TextoPayload, TextoRecord, TipoRecord
} from '../../core/models/library.models';
import { AreasService } from '../../core/services/areas.service';
import { AutoresService } from '../../core/services/autores.service';
import { EditorialesService } from '../../core/services/editoriales.service';
import { LanguageService } from '../../core/services/language.service';
import { TextosService } from '../../core/services/textos.service';
import { TiposService } from '../../core/services/tipos.service';

@Component({
  selector: 'app-textos-list',
  templateUrl: './textos-list.component.html',
  styleUrl: './textos-list.component.css'
})
export class TextosListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(TextosService);
  private readonly areasService = inject(AreasService);
  private readonly editorialesService = inject(EditorialesService);
  private readonly autoresService = inject(AutoresService);
  private readonly tiposService = inject(TiposService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;

  readonly filterInput = signal('');
  readonly appliedFilter = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<TextoRecord> | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal('');

  readonly areas = signal<AreaRecord[]>([]);
  readonly editoriales = signal<EditorialRecord[]>([]);
  readonly autores = signal<AutorRecord[]>([]);
  readonly tipos = signal<TipoRecord[]>([]);
  readonly optionsLoading = signal(false);
  readonly optionsError = signal('');

  readonly formOpen = signal(false);
  readonly saving = signal(false);
  readonly editingText = signal<TextoRecord | null>(null);
  readonly titulo = signal('');
  readonly resumen = signal('');
  readonly isbn = signal('');
  readonly edicion = signal('');
  readonly fechaPub = signal('');
  readonly areaId = signal('');
  readonly editorialId = signal('');
  readonly selectedAuthors = signal<number[]>([]);
  readonly selectedTypes = signal<number[]>([]);
  readonly selectedFiles = signal<Record<number, File>>({});
  readonly formError = signal('');

  constructor() {
    this.load(0);
    this.loadOptions();
  }

  search(event: Event): void {
    event.preventDefault();
    this.appliedFilter.set(this.filterInput().trim());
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
    this.editingText.set(null);
    this.titulo.set('');
    this.resumen.set('');
    this.isbn.set('');
    this.edicion.set('');
    this.fechaPub.set('');
    this.areaId.set('');
    this.editorialId.set('');
    this.selectedAuthors.set([]);
    this.selectedTypes.set([]);
    this.selectedFiles.set({});
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(text: TextoRecord): void {
    this.editingText.set(text);
    this.titulo.set(text.titulo);
    this.resumen.set(text.resumen ?? '');
    this.isbn.set(text.isbn ?? '');
    this.edicion.set(text.edicion === null ? '' : String(text.edicion));
    this.fechaPub.set(text.fechaPub ?? '');
    this.areaId.set(String(text.coda));
    this.editorialId.set(String(text.code));
    this.selectedAuthors.set(text.autores.map(author => author.coda));
    this.selectedTypes.set(text.tipos.map(tipo => tipo.codtipo));
    this.selectedFiles.set({});
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm(): void {
    if (this.saving()) return;
    this.formOpen.set(false);
    this.formError.set('');
  }

  toggleAuthor(coda: number, checked: boolean): void {
    const selected = new Set(this.selectedAuthors());
    checked ? selected.add(coda) : selected.delete(coda);
    this.selectedAuthors.set([...selected]);
  }

  toggleType(codtipo: number, checked: boolean): void {
    const selected = new Set(this.selectedTypes());
    checked ? selected.add(codtipo) : selected.delete(codtipo);
    this.selectedTypes.set([...selected]);
  }

  setDocument(event: Event, codtipo: number): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      this.formError.set(this.language.text('textsFileTooLarge'));
      input.value = '';
      return;
    }
    this.formError.set('');
    this.selectedFiles.update(files => ({ ...files, [codtipo]: file }));
  }

  save(event: Event): void {
    event.preventDefault();
    if (this.saving()) return;
    const title = this.titulo().trim();
    const isbn = this.isbn().trim();
    if (!title) return this.fail(this.language.text('textsTitleRequired'));
    if (title.length > 150 || this.resumen().length > 1000 || isbn.length > 20) {
      return this.fail(this.language.text('textsLengthError'));
    }
    if (!this.areaId() || !this.editorialId()) return this.fail(this.language.text('textsRequiredRelations'));
    const edition = this.edicion().trim() ? Number(this.edicion()) : null;
    if (edition !== null && (!Number.isInteger(edition) || edition < 0)) {
      return this.fail(this.language.text('textsEditionError'));
    }

    const payload: TextoPayload = {
      titulo: title,
      resumen: this.resumen().trim() || null,
      isbn: isbn || null,
      edicion: edition,
      fechaPub: this.fechaPub() || null,
      coda: Number(this.areaId()),
      code: Number(this.editorialId()),
      autores: this.selectedAuthors(),
      tipos: this.selectedTypes()
    };
    const current = this.editingText();
    const saveRequest = current ? this.service.update(current.codt, payload) : this.service.create(payload);
    this.saving.set(true);
    this.formError.set('');
    saveRequest.pipe(
      tap(saved => this.editingText.set(saved)),
      switchMap(saved => {
        const uploads = Object.entries(this.selectedFiles())
          .filter(([codtipo]) => this.selectedTypes().includes(Number(codtipo)))
          .map(([codtipo, file]) => this.service.uploadDocument(saved.codt, Number(codtipo), file));
        return uploads.length ? forkJoin(uploads).pipe(map(() => saved)) : of(saved);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.load(current ? this.page() : 0);
      },
      error: () => {
        this.saving.set(false);
        this.formError.set(this.language.text('textsSaveError'));
      }
    });
  }

  fullAuthors(text: TextoRecord): string {
    return text.autores.map(author => author.nombre).join(', ') || this.language.text('textsNoAuthors');
  }

  authorDisplayName(author: AutorRecord): string {
    return [author.ap, author.am, author.nombre]
      .map(part => part?.trim())
      .filter((part): part is string => !!part)
      .join(' ');
  }

  documentUrl(filename: string): string {
    return 'http://localhost:8080/mobile/files/textos/' + encodeURIComponent(filename);
  }

  private load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.loadError.set('');
    this.listRequest = this.service.list(this.appliedFilter(), page, 15)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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
          this.loadError.set(this.language.text('textsLoadError'));
        }
      });
  }

  private loadOptions(): void {
    this.optionsLoading.set(true);
    forkJoin({
      areas: this.allPages(page => this.areasService.list({ nombre: '', estado: '1' }, page, 100)),
      editoriales: this.allPages(page => this.editorialesService.list({ nombre: '', estado: '1' }, page, 100)),
      autores: this.allPages(page => this.autoresService.list({ filtro: '', estado: '1' }, page, 100)),
      tipos: this.allPages(page => this.tiposService.list({ nombre: '', estado: '1' }, page, 100))
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: options => {
        this.areas.set(options.areas);
        this.editoriales.set(options.editoriales);
        this.autores.set(options.autores);
        this.tipos.set(options.tipos);
        this.optionsLoading.set(false);
      },
      error: () => {
        this.optionsLoading.set(false);
        this.optionsError.set(this.language.text('textsOptionsError'));
      }
    });
  }

  private allPages<T>(fetch: (page: number) => Observable<PageResponse<T>>): Observable<T[]> {
    return fetch(0).pipe(
      expand(response => response.last ? EMPTY : fetch(response.number + 1)),
      reduce((all, response) => all.concat(response.content), [] as T[])
    );
  }

  private fail(message: string): void {
    this.formError.set(message);
  }
}

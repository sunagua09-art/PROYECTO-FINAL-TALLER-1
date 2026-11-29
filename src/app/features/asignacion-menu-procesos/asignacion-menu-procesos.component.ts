import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import {
  MenuProcesoAsignacionFiltro,
  MenuProcesoAsignacionRecord,
  MenuRecord,
  PageResponse
} from '../../core/models/library.models';
import { AsignacionMenuProcesosService } from '../../core/services/asignacion-menu-procesos.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-asignacion-menu-procesos',
  templateUrl: './asignacion-menu-procesos.component.html',
  styleUrl: './asignacion-menu-procesos.component.css'
})
export class AsignacionMenuProcesosComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(AsignacionMenuProcesosService);
  private readonly destroyRef = inject(DestroyRef);
  private menusRequest?: Subscription;
  private processesRequest?: Subscription;

  readonly menuFilterInput = signal('');
  readonly appliedMenuFilter = signal('');
  readonly menuPage = signal(0);
  readonly menus = signal<PageResponse<MenuRecord> | null>(null);
  readonly menusLoading = signal(false);
  readonly menusError = signal('');

  readonly selectedMenu = signal<MenuRecord | null>(null);
  readonly processFilterInput = signal('');
  readonly appliedProcessFilter = signal('');
  readonly assignmentFilter = signal<MenuProcesoAsignacionFiltro>('todos');
  readonly processPage = signal(0);
  readonly processes = signal<PageResponse<MenuProcesoAsignacionRecord> | null>(null);
  readonly processesLoading = signal(false);
  readonly processesError = signal('');
  readonly actionError = signal('');
  readonly savedMessage = signal('');
  readonly savingAssignments = signal<Set<string>>(new Set());

  constructor() {
    this.loadMenus(0);
  }

  searchMenus(event: Event): void {
    event.preventDefault();
    this.appliedMenuFilter.set(this.menuFilterInput().trim());
    this.loadMenus(0);
  }

  refreshMenus(): void {
    this.menuFilterInput.set(this.appliedMenuFilter());
    this.loadMenus(this.menuPage());
  }

  changeMenuPage(direction: -1 | 1): void {
    const data = this.menus();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadMenus(this.menuPage() - 1);
    if (direction > 0 && !data.last) this.loadMenus(this.menuPage() + 1);
  }

  selectMenu(menu: MenuRecord): void {
    if (this.selectedMenu()?.codm === menu.codm) return;
    this.selectedMenu.set(menu);
    this.actionError.set('');
    this.savedMessage.set('');
    this.loadProcesses(0);
  }

  searchProcesses(event: Event): void {
    event.preventDefault();
    this.appliedProcessFilter.set(this.processFilterInput().trim());
    this.loadProcesses(0);
  }

  changeAssignmentFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value as MenuProcesoAsignacionFiltro;
    this.assignmentFilter.set(value);
    this.savedMessage.set('');
    this.loadProcesses(0);
  }

  changeProcessPage(direction: -1 | 1): void {
    const data = this.processes();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadProcesses(this.processPage() - 1);
    if (direction > 0 && !data.last) this.loadProcesses(this.processPage() + 1);
  }

  isSaving(menuId: number, processId: number): boolean {
    return this.savingAssignments().has(this.assignmentKey(menuId, processId));
  }

  toggleProcess(process: MenuProcesoAsignacionRecord, asignado: boolean): void {
    const menu = this.selectedMenu();
    if (!menu || process.asignado === asignado || this.isSaving(menu.codm, process.codp)) return;

    const key = this.assignmentKey(menu.codm, process.codp);
    this.setSaving(key, true);
    this.actionError.set('');
    this.savedMessage.set('');
    this.service.cambiarAsignacion(menu.codm, process.codp, asignado)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.setSaving(key, false);
          if (this.selectedMenu()?.codm !== menu.codm) return;

          if (this.assignmentFilter() === 'todos') {
            const current = this.processes();
            if (current) {
              this.processes.set({
                ...current,
                content: current.content.map(item =>
                  item.codp === updated.codp ? { ...item, asignado: updated.asignado } : item
                )
              });
            }
          } else {
            this.loadProcesses(this.processPage());
          }
          this.savedMessage.set(this.language.text('menuAssignmentSaved'));
        },
        error: error => {
          this.setSaving(key, false);
          if (this.selectedMenu()?.codm !== menu.codm) return;
          this.actionError.set(this.backendMessage(error, 'menuAssignmentSaveError'));
          this.loadProcesses(this.processPage());
        }
      });
  }

  private loadMenus(page: number): void {
    this.menusRequest?.unsubscribe();
    this.menuPage.set(page);
    this.menusLoading.set(true);
    this.menusError.set('');
    this.menusRequest = this.service.listarMenus(this.appliedMenuFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.loadMenus(Math.max(data.totalPages - 1, 0));
            return;
          }
          const previous = this.selectedMenu();
          const selected = data.content.find(menu => menu.codm === previous?.codm)
            ?? data.content[0]
            ?? null;
          this.menus.set(data);
          this.menuPage.set(data.number);
          this.selectedMenu.set(selected);
          this.menusLoading.set(false);

          if (selected) {
            const sameMenu = previous?.codm === selected.codm;
            this.loadProcesses(sameMenu ? this.processPage() : 0);
          } else {
            this.processesRequest?.unsubscribe();
            this.processes.set(null);
            this.processesLoading.set(false);
            this.processPage.set(0);
          }
        },
        error: () => {
          this.menus.set(null);
          this.menusLoading.set(false);
          this.menusError.set(this.language.text('menuAssignmentMenusLoadError'));
        }
      });
  }

  private loadProcesses(page: number): void {
    const menu = this.selectedMenu();
    this.processesRequest?.unsubscribe();
    if (!menu) {
      this.processes.set(null);
      this.processesLoading.set(false);
      return;
    }

    this.processPage.set(page);
    this.processesLoading.set(true);
    this.processesError.set('');
    this.processesRequest = this.service.listarProcesos(
      menu.codm,
      this.appliedProcessFilter(),
      this.assignmentFilter(),
      page
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
          this.loadProcesses(Math.max(data.totalPages - 1, 0));
          return;
        }
        this.processes.set(data);
        this.processPage.set(data.number);
        this.processesLoading.set(false);
      },
      error: () => {
        this.processes.set(null);
        this.processesLoading.set(false);
        this.processesError.set(this.language.text('menuAssignmentProcessesLoadError'));
      }
    });
  }

  private setSaving(key: string, saving: boolean): void {
    const next = new Set(this.savingAssignments());
    if (saving) next.add(key);
    else next.delete(key);
    this.savingAssignments.set(next);
  }

  private assignmentKey(menuId: number, processId: number): string {
    return menuId + ':' + processId;
  }

  private backendMessage(error: unknown, fallbackKey: string): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { mensaje?: unknown; message?: unknown; detail?: unknown };
      const message = body.mensaje ?? body.message ?? body.detail;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text(fallbackKey);
  }
}

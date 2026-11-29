import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import {
  PageResponse,
  RolMenuAsignacionFiltro,
  RolMenuAsignacionRecord,
  RoleRecord
} from '../../core/models/library.models';
import { AsignacionMenusRolesService } from '../../core/services/asignacion-menus-roles.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-asignacion-menus-roles',
  templateUrl: './asignacion-menus-roles.component.html',
  styleUrl: './asignacion-menus-roles.component.css'
})
export class AsignacionMenusRolesComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(AsignacionMenusRolesService);
  private readonly destroyRef = inject(DestroyRef);
  private rolesRequest?: Subscription;
  private menusRequest?: Subscription;

  readonly roleFilterInput = signal('');
  readonly appliedRoleFilter = signal('');
  readonly rolePage = signal(0);
  readonly roles = signal<PageResponse<RoleRecord> | null>(null);
  readonly rolesLoading = signal(false);
  readonly rolesError = signal('');

  readonly selectedRole = signal<RoleRecord | null>(null);
  readonly menuFilterInput = signal('');
  readonly appliedMenuFilter = signal('');
  readonly assignmentFilter = signal<RolMenuAsignacionFiltro>('todos');
  readonly menuPage = signal(0);
  readonly menus = signal<PageResponse<RolMenuAsignacionRecord> | null>(null);
  readonly menusLoading = signal(false);
  readonly menusError = signal('');
  readonly actionError = signal('');
  readonly savedMessage = signal('');
  readonly savingAssignments = signal<Set<string>>(new Set());

  constructor() { this.loadRoles(0); }

  searchRoles(event: Event): void {
    event.preventDefault();
    this.appliedRoleFilter.set(this.roleFilterInput().trim());
    this.loadRoles(0);
  }

  changeRolePage(direction: -1 | 1): void {
    const data = this.roles();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadRoles(this.rolePage() - 1);
    if (direction > 0 && !data.last) this.loadRoles(this.rolePage() + 1);
  }

  selectRole(role: RoleRecord): void {
    if (this.selectedRole()?.codr === role.codr) return;
    this.selectedRole.set(role);
    this.actionError.set('');
    this.savedMessage.set('');
    this.loadMenus(0);
  }

  searchMenus(event: Event): void {
    event.preventDefault();
    this.appliedMenuFilter.set(this.menuFilterInput().trim());
    this.loadMenus(0);
  }

  changeAssignmentFilter(event: Event): void {
    this.assignmentFilter.set((event.target as HTMLInputElement).value as RolMenuAsignacionFiltro);
    this.savedMessage.set('');
    this.loadMenus(0);
  }

  changeMenuPage(direction: -1 | 1): void {
    const data = this.menus();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadMenus(this.menuPage() - 1);
    if (direction > 0 && !data.last) this.loadMenus(this.menuPage() + 1);
  }

  isSaving(roleId: number, menuId: number): boolean {
    return this.savingAssignments().has(this.assignmentKey(roleId, menuId));
  }

  toggleMenu(menu: RolMenuAsignacionRecord, asignado: boolean): void {
    const role = this.selectedRole();
    if (!role || menu.asignado === asignado || this.isSaving(role.codr, menu.codm)) return;
    const key = this.assignmentKey(role.codr, menu.codm);
    this.setSaving(key, true);
    this.actionError.set('');
    this.savedMessage.set('');
    this.service.cambiarAsignacion(role.codr, menu.codm, asignado)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.setSaving(key, false);
          if (this.selectedRole()?.codr !== role.codr) return;
          if (this.assignmentFilter() === 'todos') {
            const current = this.menus();
            if (current) this.menus.set({
              ...current,
              content: current.content.map(item => item.codm === updated.codm
                ? { ...item, asignado: updated.asignado } : item)
            });
          } else {
            this.loadMenus(this.menuPage());
          }
          this.savedMessage.set(this.language.text('roleMenuAssignmentSaved'));
        },
        error: error => {
          this.setSaving(key, false);
          if (this.selectedRole()?.codr !== role.codr) return;
          this.actionError.set(this.backendMessage(error));
          this.loadMenus(this.menuPage());
        }
      });
  }

  private loadRoles(page: number): void {
    this.rolesRequest?.unsubscribe();
    this.rolePage.set(page);
    this.rolesLoading.set(true);
    this.rolesError.set('');
    this.rolesRequest = this.service.listarRoles(this.appliedRoleFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.loadRoles(Math.max(data.totalPages - 1, 0));
            return;
          }
          const previous = this.selectedRole();
          const selected = data.content.find(role => role.codr === previous?.codr) ?? data.content[0] ?? null;
          this.roles.set(data);
          this.rolePage.set(data.number);
          this.selectedRole.set(selected);
          this.rolesLoading.set(false);
          if (selected) this.loadMenus(previous?.codr === selected.codr ? this.menuPage() : 0);
          else {
            this.menusRequest?.unsubscribe();
            this.menus.set(null);
            this.menusLoading.set(false);
            this.menuPage.set(0);
          }
        },
        error: () => {
          this.roles.set(null);
          this.rolesLoading.set(false);
          this.rolesError.set(this.language.text('roleMenuRolesLoadError'));
        }
      });
  }

  private loadMenus(page: number): void {
    const role = this.selectedRole();
    this.menusRequest?.unsubscribe();
    if (!role) {
      this.menus.set(null);
      this.menusLoading.set(false);
      return;
    }
    this.menuPage.set(page);
    this.menusLoading.set(true);
    this.menusError.set('');
    this.menusRequest = this.service.listarMenus(
      role.codr, this.appliedMenuFilter(), this.assignmentFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.loadMenus(Math.max(data.totalPages - 1, 0));
            return;
          }
          this.menus.set(data);
          this.menuPage.set(data.number);
          this.menusLoading.set(false);
        },
        error: () => {
          this.menus.set(null);
          this.menusLoading.set(false);
          this.menusError.set(this.language.text('roleMenuMenusLoadError'));
        }
      });
  }

  private setSaving(key: string, saving: boolean): void {
    const next = new Set(this.savingAssignments());
    if (saving) next.add(key); else next.delete(key);
    this.savingAssignments.set(next);
  }

  private assignmentKey(roleId: number, menuId: number): string { return roleId + ':' + menuId; }

  private backendMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { message?: unknown; detail?: unknown };
      const message = body.message ?? body.detail;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text('roleMenuAssignmentError');
  }
}

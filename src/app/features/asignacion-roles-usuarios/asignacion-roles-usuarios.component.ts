import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import {
  AsignacionUsuarioRecord,
  PageResponse,
  RolUsuarioAsignacionFiltro,
  RolUsuarioAsignacionRecord
} from '../../core/models/library.models';
import { AsignacionRolesUsuariosService } from '../../core/services/asignacion-roles-usuarios.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-asignacion-roles-usuarios',
  templateUrl: './asignacion-roles-usuarios.component.html',
  styleUrl: './asignacion-roles-usuarios.component.css'
})
export class AsignacionRolesUsuariosComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(AsignacionRolesUsuariosService);
  private readonly destroyRef = inject(DestroyRef);
  private usersRequest?: Subscription;
  private rolesRequest?: Subscription;

  readonly userFilterInput = signal('');
  readonly appliedUserFilter = signal('');
  readonly userPage = signal(0);
  readonly users = signal<PageResponse<AsignacionUsuarioRecord> | null>(null);
  readonly usersLoading = signal(false);
  readonly usersError = signal('');

  readonly selectedUser = signal<AsignacionUsuarioRecord | null>(null);
  readonly roleFilterInput = signal('');
  readonly appliedRoleFilter = signal('');
  readonly assignmentFilter = signal<RolUsuarioAsignacionFiltro>('todos');
  readonly rolePage = signal(0);
  readonly roles = signal<PageResponse<RolUsuarioAsignacionRecord> | null>(null);
  readonly rolesLoading = signal(false);
  readonly rolesError = signal('');
  readonly actionError = signal('');
  readonly savedMessage = signal('');
  readonly savingAssignments = signal<Set<string>>(new Set());

  constructor() { this.loadUsers(0); }

  nombreCompleto(user: AsignacionUsuarioRecord): string {
    return [user.nombre, user.ap, user.am].filter(part => !!part?.trim()).join(' ');
  }

  searchUsers(event: Event): void {
    event.preventDefault();
    this.appliedUserFilter.set(this.userFilterInput().trim());
    this.loadUsers(0);
  }

  changeUserPage(direction: -1 | 1): void {
    const data = this.users();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadUsers(this.userPage() - 1);
    if (direction > 0 && !data.last) this.loadUsers(this.userPage() + 1);
  }

  selectUser(user: AsignacionUsuarioRecord): void {
    if (this.selectedUser()?.login === user.login) return;
    this.selectedUser.set(user);
    this.actionError.set('');
    this.savedMessage.set('');
    this.loadRoles(0);
  }

  searchRoles(event: Event): void {
    event.preventDefault();
    this.appliedRoleFilter.set(this.roleFilterInput().trim());
    this.loadRoles(0);
  }

  changeAssignmentFilter(event: Event): void {
    this.assignmentFilter.set((event.target as HTMLInputElement).value as RolUsuarioAsignacionFiltro);
    this.savedMessage.set('');
    this.loadRoles(0);
  }

  changeRolePage(direction: -1 | 1): void {
    const data = this.roles();
    if (!data) return;
    if (direction < 0 && !data.first) this.loadRoles(this.rolePage() - 1);
    if (direction > 0 && !data.last) this.loadRoles(this.rolePage() + 1);
  }

  isSaving(login: string, roleId: number): boolean {
    return this.savingAssignments().has(this.assignmentKey(login, roleId));
  }

  toggleRole(role: RolUsuarioAsignacionRecord, asignado: boolean): void {
    const user = this.selectedUser();
    if (!user || role.asignado === asignado || this.isSaving(user.login, role.codr)) return;
    const key = this.assignmentKey(user.login, role.codr);
    this.setSaving(key, true);
    this.actionError.set('');
    this.savedMessage.set('');
    this.service.cambiarAsignacion(user.login, role.codr, asignado)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.setSaving(key, false);
          if (this.selectedUser()?.login !== user.login) return;
          if (this.assignmentFilter() === 'todos') {
            const current = this.roles();
            if (current) this.roles.set({
              ...current,
              content: current.content.map(item => item.codr === updated.codr
                ? { ...item, asignado: updated.asignado } : item)
            });
          } else {
            this.loadRoles(this.rolePage());
          }
          this.savedMessage.set(this.language.text('userRoleAssignmentSaved'));
        },
        error: error => {
          this.setSaving(key, false);
          if (this.selectedUser()?.login !== user.login) return;
          this.actionError.set(this.backendMessage(error));
          this.loadRoles(this.rolePage());
        }
      });
  }

  private loadUsers(page: number): void {
    this.usersRequest?.unsubscribe();
    this.userPage.set(page);
    this.usersLoading.set(true);
    this.usersError.set('');
    this.usersRequest = this.service.listarUsuarios(this.appliedUserFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.loadUsers(Math.max(data.totalPages - 1, 0));
            return;
          }
          const previous = this.selectedUser();
          const selected = data.content.find(user => user.login === previous?.login) ?? data.content[0] ?? null;
          this.users.set(data);
          this.userPage.set(data.number);
          this.selectedUser.set(selected);
          this.usersLoading.set(false);
          if (selected) this.loadRoles(previous?.login === selected.login ? this.rolePage() : 0);
          else {
            this.rolesRequest?.unsubscribe();
            this.roles.set(null);
            this.rolesLoading.set(false);
            this.rolePage.set(0);
          }
        },
        error: () => {
          this.users.set(null);
          this.usersLoading.set(false);
          this.usersError.set(this.language.text('userRoleUsersLoadError'));
        }
      });
  }

  private loadRoles(page: number): void {
    const user = this.selectedUser();
    this.rolesRequest?.unsubscribe();
    if (!user) {
      this.roles.set(null);
      this.rolesLoading.set(false);
      return;
    }
    this.rolePage.set(page);
    this.rolesLoading.set(true);
    this.rolesError.set('');
    this.rolesRequest = this.service.listarRoles(
      user.login, this.appliedRoleFilter(), this.assignmentFilter(), page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: data => {
          if (page > 0 && (data.totalPages === 0 || page >= data.totalPages)) {
            this.loadRoles(Math.max(data.totalPages - 1, 0));
            return;
          }
          this.roles.set(data);
          this.rolePage.set(data.number);
          this.rolesLoading.set(false);
        },
        error: () => {
          this.roles.set(null);
          this.rolesLoading.set(false);
          this.rolesError.set(this.language.text('userRoleRolesLoadError'));
        }
      });
  }

  private setSaving(key: string, saving: boolean): void {
    const next = new Set(this.savingAssignments());
    if (saving) next.add(key); else next.delete(key);
    this.savingAssignments.set(next);
  }

  private assignmentKey(login: string, roleId: number): string { return login + ':' + roleId; }

  private backendMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const body = error.error as { message?: unknown; detail?: unknown };
      const message = body.message ?? body.detail;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return this.language.text('userRoleAssignmentError');
  }
}

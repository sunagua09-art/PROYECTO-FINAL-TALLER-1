import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, map, of, Subject, Subscription, switchMap } from 'rxjs';
import { DashboardComponent } from '../../features/dashboard/dashboard/dashboard.component';
import { LoginModalComponent } from '../../features/auth/login/login-modal.component';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';
import { LanguageService } from '../../core/services/language.service';
import type { NavigationMenu, NavigationMenuGroup, NavigationProcess, NavigationRole } from '../../core/models/library.models';
import { isExtraCatalogProcess, processView } from '../../shared/data/menu.data';

@Component({
  selector: 'app-shell',
  imports: [DashboardComponent, HeaderComponent, LoginModalComponent, SidebarComponent],
  templateUrl: './shell.component.html'
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly navigation = inject(NavigationService);
  private readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly selectedRole = new Subject<number | null>();
  private roleRequest?: Subscription;

  readonly sidebarOpen = signal(false);
  readonly loginOpen = signal(false);
  readonly roles = signal<NavigationRole[]>([]);
  readonly selectedRoleId = signal<number | null>(null);
  readonly menuGroups = signal<NavigationMenuGroup[]>([]);
  readonly rolesLoading = signal(false);
  readonly menusLoading = signal(false);
  readonly navigationError = signal('');
  readonly selectedProcessId = signal<number | null>(null);
  readonly processTitle = signal('');
  readonly view = signal('search');

  constructor() {
    this.selectedRole.pipe(
      switchMap(roleId => {
        this.menusLoading.set(roleId !== null);
        this.navigationError.set('');
        if (roleId === null) return of([] as NavigationMenuGroup[]);

        return this.navigation.getMenus(roleId).pipe(
          switchMap(menus => this.loadProcessesForMenus(roleId, menus)),
          catchError(() => {
            this.navigationError.set(this.language.text('navigationLoadFailed'));
            return of([] as NavigationMenuGroup[]);
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(groups => {
      this.menuGroups.set(groups);
      this.menusLoading.set(false);
    });

    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.loadRoles();
      } else {
        this.clearNavigation();
      }
    });
  }

  selectRole(roleId: number | null): void {
    const validRoleId = this.roles().some(role => role.codr === roleId) ? roleId : null;
    this.selectedRoleId.set(validRoleId);
    this.selectedProcessId.set(null);
    this.processTitle.set('');
    this.view.set('search');
    this.menuGroups.set([]);
    this.selectedRole.next(validRoleId);
  }

  selectProcess(process: NavigationProcess): void {
    this.selectedProcessId.set(process.codp);
    this.processTitle.set(process.nombre);
    this.view.set(processView(process.enlace, process.nombre));
  }

  navigateView(view: string): void {
    this.selectedProcessId.set(null);
    this.processTitle.set(view === 'areas' ? this.language.text('areasManagement') : '');
    this.view.set(view);
  }

  private loadRoles(): void {
    this.roleRequest?.unsubscribe();
    this.rolesLoading.set(true);
    this.navigationError.set('');
    this.roleRequest = this.navigation.getRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: roles => {
          if (!this.auth.isAuthenticated()) return;
          this.roles.set(roles);
          this.rolesLoading.set(false);
          this.selectRole(roles[0]?.codr ?? null);
        },
        error: () => {
          if (!this.auth.isAuthenticated()) return;
          this.roles.set([]);
          this.rolesLoading.set(false);
          this.selectRole(null);
          this.navigationError.set(this.language.text('navigationLoadFailed'));
        }
      });
  }

  private loadProcessesForMenus(
    roleId: number,
    menus: NavigationMenu[]
  ) {
    if (menus.length === 0) return of([] as NavigationMenuGroup[]);

    return forkJoin(menus.map(menu =>
      this.navigation.getProcesses(roleId, menu.codm).pipe(
        map(procesos => ({
          ...menu,
          procesos: procesos.filter(proceso => !isExtraCatalogProcess(proceso.enlace, proceso.nombre))
        }))
      )
    ));
  }

  private clearNavigation(): void {
    this.roleRequest?.unsubscribe();
    this.roles.set([]);
    this.rolesLoading.set(false);
    this.selectedRoleId.set(null);
    this.menuGroups.set([]);
    this.menusLoading.set(false);
    this.navigationError.set('');
    this.selectedProcessId.set(null);
    this.processTitle.set('');
    this.view.set('search');
    this.selectedRole.next(null);
  }
}
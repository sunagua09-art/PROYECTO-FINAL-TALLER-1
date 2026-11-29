import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { NavigationMenu, NavigationProcess, NavigationRole } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/navigation';

  getRoles() {
    return this.http.get<NavigationRole[]>(this.apiUrl + '/roles');
  }

  getMenus(roleId: number) {
    return this.http.get<NavigationMenu[]>(this.apiUrl + '/roles/' + roleId + '/menus');
  }

  getProcesses(roleId: number, menuId: number) {
    return this.http.get<NavigationProcess[]>(
      this.apiUrl + '/roles/' + roleId + '/menus/' + menuId + '/procesos'
    );
  }
}
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  PageResponse,
  RolMenuAsignacionFiltro,
  RolMenuAsignacionRecord,
  RoleRecord
} from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AsignacionMenusRolesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/rol-menus';

  listarRoles(filtro: string, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<RoleRecord>>(this.apiUrl + '/roles', { params });
  }

  listarMenus(roleId: number, filtro: string, asignacion: RolMenuAsignacionFiltro, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size).set('asignacion', asignacion);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<RolMenuAsignacionRecord>>(
      this.apiUrl + '/roles/' + roleId + '/menus', { params });
  }

  cambiarAsignacion(roleId: number, menuId: number, asignado: boolean) {
    return this.http.put<RolMenuAsignacionRecord>(
      this.apiUrl + '/roles/' + roleId + '/menus/' + menuId, { asignado });
  }
}

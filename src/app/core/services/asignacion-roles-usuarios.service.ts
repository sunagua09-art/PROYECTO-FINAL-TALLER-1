import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AsignacionUsuarioRecord,
  PageResponse,
  RolUsuarioAsignacionFiltro,
  RolUsuarioAsignacionRecord
} from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AsignacionRolesUsuariosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/rol-usuarios';

  listarUsuarios(filtro: string, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<AsignacionUsuarioRecord>>(this.apiUrl + '/usuarios', { params });
  }

  listarRoles(login: string, filtro: string, asignacion: RolUsuarioAsignacionFiltro, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size).set('asignacion', asignacion);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<RolUsuarioAsignacionRecord>>(
      this.apiUrl + '/usuarios/' + encodeURIComponent(login) + '/roles', { params });
  }

  cambiarAsignacion(login: string, roleId: number, asignado: boolean) {
    return this.http.put<RolUsuarioAsignacionRecord>(
      this.apiUrl + '/usuarios/' + encodeURIComponent(login) + '/roles/' + roleId, { asignado });
  }
}

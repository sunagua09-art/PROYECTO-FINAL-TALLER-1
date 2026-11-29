import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { RolePayload, RoleRecord, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/roles';

  list(filters: { nombre: string; estado: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<RoleRecord>>(this.apiUrl, { params });
  }

  create(payload: RolePayload) {
    return this.http.post<RoleRecord>(this.apiUrl, payload);
  }

  update(codr: number, payload: RolePayload) {
    return this.http.put<RoleRecord>(this.apiUrl + '/' + codr, payload);
  }

  changeStatus(codr: number, estado: 0 | 1) {
    return this.http.patch<RoleRecord>(this.apiUrl + '/' + codr + '/estado', { estado });
  }
}



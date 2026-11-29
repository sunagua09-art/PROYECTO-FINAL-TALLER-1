import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MenuPayload, MenuRecord, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class MenusService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/menus';

  list(filters: { nombre: string; estado: string }, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<MenuRecord>>(this.apiUrl, { params });
  }

  create(payload: MenuPayload) {
    return this.http.post<MenuRecord>(this.apiUrl, payload);
  }

  update(codm: number, payload: MenuPayload) {
    return this.http.put<MenuRecord>(`${this.apiUrl}/${codm}`, payload);
  }

  changeStatus(codm: number, estado: 0 | 1) {
    return this.http.patch<MenuRecord>(`${this.apiUrl}/${codm}/estado`, { estado });
  }
}

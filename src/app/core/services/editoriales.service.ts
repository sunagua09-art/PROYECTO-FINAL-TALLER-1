import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { EditorialPayload, EditorialRecord, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class EditorialesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/editoriales';

  list(filters: { nombre: string; estado: string }, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<EditorialRecord>>(this.apiUrl, { params });
  }

  create(payload: EditorialPayload) {
    return this.http.post<EditorialRecord>(this.apiUrl, payload);
  }

  update(code: number, payload: EditorialPayload) {
    return this.http.put<EditorialRecord>(this.apiUrl + '/' + code, payload);
  }

  changeStatus(code: number, estado: 0 | 1) {
    return this.http.patch<EditorialRecord>(this.apiUrl + '/' + code + '/estado', { estado });
  }
}

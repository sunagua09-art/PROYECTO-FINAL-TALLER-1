import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PageResponse, TipoPayload, TipoRecord } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class TiposService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/tipos';

  list(filters: { nombre: string; estado: string }, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<TipoRecord>>(this.apiUrl, { params });
  }

  create(payload: TipoPayload) {
    return this.http.post<TipoRecord>(this.apiUrl, payload);
  }

  update(codtipo: number, payload: TipoPayload) {
    return this.http.put<TipoRecord>(this.apiUrl + '/' + codtipo, payload);
  }

  changeStatus(codtipo: number, estado: 0 | 1) {
    return this.http.patch<TipoRecord>(this.apiUrl + '/' + codtipo + '/estado', { estado });
  }
}

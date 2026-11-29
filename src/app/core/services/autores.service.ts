import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AutorPayload, AutorRecord, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AutoresService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/autores';

  list(filters: { filtro: string; estado: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.filtro.trim()) params = params.set('filtro', filters.filtro.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<AutorRecord>>(this.apiUrl, { params });
  }

  create(payload: AutorPayload) {
    return this.http.post<AutorRecord>(this.apiUrl, payload);
  }

  update(coda: number, payload: AutorPayload) {
    return this.http.put<AutorRecord>(this.apiUrl + '/' + coda, payload);
  }

  changeStatus(coda: number, estado: 0 | 1) {
    return this.http.patch<AutorRecord>(this.apiUrl + '/' + coda + '/estado', { estado });
  }
}

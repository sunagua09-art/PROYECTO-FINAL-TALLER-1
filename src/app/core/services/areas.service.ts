import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AreaRecord, AreaPayload, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AreasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/areas';

  list(filters: { nombre: string; estado: string }, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<AreaRecord>>(this.apiUrl, { params });
  }

  create(payload: AreaPayload) {
    return this.http.post<AreaRecord>(this.apiUrl, payload);
  }

  update(coda: number, payload: AreaPayload) {
    return this.http.put<AreaRecord>(this.apiUrl + '/' + coda, payload);
  }

  changeStatus(coda: number, estado: 0 | 1) {
    return this.http.patch<AreaRecord>(this.apiUrl + '/' + coda + '/estado', { estado });
  }
}
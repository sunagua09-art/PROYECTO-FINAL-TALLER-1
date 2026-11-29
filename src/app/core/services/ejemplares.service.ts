import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { EjemplarPayload, EjemplarRecord, PageResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class EjemplaresService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/ejemplares';

  list(filters: { filtro: string; estado: string; disponible: string }, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.filtro.trim()) params = params.set('filtro', filters.filtro.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    if (filters.disponible) params = params.set('disponible', filters.disponible);
    return this.http.get<PageResponse<EjemplarRecord>>(this.apiUrl, { params });
  }

  create(payload: EjemplarPayload) {
    return this.http.post<EjemplarRecord>(this.apiUrl, payload);
  }

  update(codinv: number, payload: EjemplarPayload) {
    return this.http.put<EjemplarRecord>(`${this.apiUrl}/${codinv}`, payload);
  }

  changeStatus(codinv: number, estado: 0 | 1) {
    return this.http.patch<EjemplarRecord>(`${this.apiUrl}/${codinv}/estado`, { estado });
  }
}

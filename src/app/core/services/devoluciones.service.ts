import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { DevolucionDetalle, DevolucionRecord, PageResponse, PrestamoRecord } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class DevolucionesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/devoluciones';

  loans(filters: { fechaDesde: string; fechaHasta: string; estudiante: string; estado: string; codinv: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size).set('estado', filters.estado);
    if (filters.fechaDesde) params = params.set('fechaDesde', filters.fechaDesde);
    if (filters.fechaHasta) params = params.set('fechaHasta', filters.fechaHasta);
    if (filters.estudiante.trim()) params = params.set('estudiante', filters.estudiante.trim());
    if (filters.codinv.trim()) params = params.set('codinv', filters.codinv.trim());
    return this.http.get<PageResponse<PrestamoRecord>>(this.apiUrl + '/prestamos', { params });
  }

  register(codp: number, codigosInventario: number[]) {
    return this.http.post<DevolucionRecord>(this.apiUrl + '/prestamos/' + codp, { codigosInventario });
  }

  list(filters: { fechaDesde: string; fechaHasta: string; estudiante: string; estado: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.fechaDesde) params = params.set('fechaDesde', filters.fechaDesde);
    if (filters.fechaHasta) params = params.set('fechaHasta', filters.fechaHasta);
    if (filters.estudiante.trim()) params = params.set('estudiante', filters.estudiante.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<DevolucionRecord>>(this.apiUrl, { params });
  }

  detail(codd: number) {
    return this.http.get<DevolucionDetalle>(this.apiUrl + '/' + codd);
  }

  annul(codd: number) {
    return this.http.patch<DevolucionRecord>(this.apiUrl + '/' + codd + '/estado', { estado: 0 });
  }
}

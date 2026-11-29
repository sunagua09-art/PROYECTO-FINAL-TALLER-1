import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  EjemplarDisponiblePrestamo,
  EstudiantePrestamo,
  PageResponse,
  PrestamoDetalle,
  PrestamoPayload,
  PrestamoRecord
} from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/prestamos';

  list(filters: { fechaDesde: string; fechaHasta: string; estudiante: string; estado: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.fechaDesde) params = params.set('fechaDesde', filters.fechaDesde);
    if (filters.fechaHasta) params = params.set('fechaHasta', filters.fechaHasta);
    if (filters.estudiante.trim()) params = params.set('estudiante', filters.estudiante.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    return this.http.get<PageResponse<PrestamoRecord>>(this.apiUrl, { params });
  }

  students(filtro: string) {
    let params = new HttpParams();
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<EstudiantePrestamo[]>(this.apiUrl + '/estudiantes', { params });
  }

  availableCopies(filtro: string) {
    let params = new HttpParams();
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<EjemplarDisponiblePrestamo[]>(this.apiUrl + '/ejemplares-disponibles', { params });
  }

  detail(codp: number) {
    return this.http.get<PrestamoDetalle>(this.apiUrl + '/' + codp);
  }

  create(payload: PrestamoPayload) {
    return this.http.post<PrestamoRecord>(this.apiUrl, payload);
  }

  cancel(codp: number) {
    return this.http.patch<PrestamoRecord>(this.apiUrl + '/' + codp + '/estado', { estado: 0 });
  }
}

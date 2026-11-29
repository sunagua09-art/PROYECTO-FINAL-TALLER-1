import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { FotoResponse, PageResponse, PersonaDetalle, PersonaListado, PersonaPayload } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class PersonasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/personas';

  list(filters: { nombre: string; estado: string; tipo: string }, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.nombre.trim()) params = params.set('nombre', filters.nombre.trim());
    if (filters.estado) params = params.set('estado', filters.estado);
    if (filters.tipo) params = params.set('tipo', filters.tipo);
    return this.http.get<PageResponse<PersonaListado>>(this.apiUrl, { params });
  }

  detail(codper: number) {
    return this.http.get<PersonaDetalle>(`${this.apiUrl}/${codper}`);
  }

  create(persona: PersonaPayload) {
    return this.http.post<PersonaDetalle>(this.apiUrl, persona);
  }

  update(codper: number, persona: PersonaPayload) {
    return this.http.put<PersonaDetalle>(`${this.apiUrl}/${codper}`, persona);
  }

  uploadPhoto(file: File) {
    const body = new FormData();
    body.append('foto', file);
    return this.http.post<FotoResponse>(`${this.apiUrl}/foto`, body);
  }

  uploadProfilePhoto(file: File) {
    const body = new FormData();
    body.append('foto', file);
    return this.http.post<FotoResponse>(this.apiUrl + '/perfil/foto', body);
  }

  createAccount(codper: number, credentials: { login: string; passwd: string; repetirPasswd: string }) {
    return this.http.post<PersonaDetalle>(this.apiUrl + '/' + codper + '/cuenta', credentials);
  }

  changePassword(codper: number, credentials: { passwd: string; repetirPasswd: string }) {
    return this.http.put<PersonaDetalle>(this.apiUrl + '/' + codper + '/cuenta/password', credentials);
  }

  changeStatus(codper: number, estado: 0 | 1) {
    return this.http.patch<PersonaDetalle>(this.apiUrl + '/' + codper + '/estado', { estado });
  }

}
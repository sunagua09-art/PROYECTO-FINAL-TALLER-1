import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PageResponse, TextoPayload, TextoRecord } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class TextosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/textos';

  list(filtro: string, page: number, size = 15) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<TextoRecord>>(this.apiUrl, { params });
  }

  detail(codt: number) {
    return this.http.get<TextoRecord>(this.apiUrl + '/' + codt);
  }

  create(payload: TextoPayload) {
    return this.http.post<TextoRecord>(this.apiUrl, payload);
  }

  update(codt: number, payload: TextoPayload) {
    return this.http.put<TextoRecord>(this.apiUrl + '/' + codt, payload);
  }

  uploadDocument(codt: number, codtipo: number, archivo: File) {
    const form = new FormData();
    form.append('archivo', archivo);
    return this.http.post<{ docum: string; url: string }>(
      `${this.apiUrl}/${codt}/tipos/${codtipo}/documento`, form
    );
  }
}

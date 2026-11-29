import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  CatalogoDigitalOpciones,
  CatalogoDigitalResultado,
  PageResponse
} from '../models/library.models';

export interface CatalogoDigitalFiltro {
  titulo: string;
  autor: string;
  coda: number | null;
  code: number | null;
  codtipo: number | null;
}

@Injectable({ providedIn: 'root' })
export class CatalogoDigitalService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/web/catalogo';

  opciones() {
    return this.http.get<CatalogoDigitalOpciones>(this.apiUrl + '/opciones');
  }

  buscar(filtro: CatalogoDigitalFiltro, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtro.titulo.trim()) params = params.set('titulo', filtro.titulo.trim());
    if (filtro.autor.trim()) params = params.set('autor', filtro.autor.trim());
    if (filtro.coda !== null) params = params.set('coda', filtro.coda);
    if (filtro.code !== null) params = params.set('code', filtro.code);
    if (filtro.codtipo !== null) params = params.set('codtipo', filtro.codtipo);
    return this.http.get<PageResponse<CatalogoDigitalResultado>>(this.apiUrl + '/buscar', { params });
  }
}

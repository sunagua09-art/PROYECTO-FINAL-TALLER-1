import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  MenuProcesoAsignacionFiltro,
  MenuProcesoAsignacionRecord,
  MenuRecord,
  PageResponse
} from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AsignacionMenuProcesosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/menu-procesos';

  listarMenus(filtro: string, page: number, size = 10) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<MenuRecord>>(this.apiUrl + '/menus', { params });
  }

  listarProcesos(
    menuId: number,
    filtro: string,
    asignacion: MenuProcesoAsignacionFiltro,
    page: number,
    size = 10
  ) {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('asignacion', asignacion);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PageResponse<MenuProcesoAsignacionRecord>>(
      this.apiUrl + '/menus/' + menuId + '/procesos',
      { params }
    );
  }

  cambiarAsignacion(menuId: number, procesoId: number, asignado: boolean) {
    return this.http.put<MenuProcesoAsignacionRecord>(
      this.apiUrl + '/menus/' + menuId + '/procesos/' + procesoId,
      { asignado }
    );
  }
}

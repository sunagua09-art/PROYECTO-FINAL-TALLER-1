import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

interface MensajeResponse {
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class SaludoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/prueba/saludo';

  obtenerSaludo(): Observable<MensajeResponse> {
    return this.http.get<MensajeResponse>(this.apiUrl);
  }
}
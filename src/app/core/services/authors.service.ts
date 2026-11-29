import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AuthorValidationPayload, AuthorValidationResponse } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AuthorsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/autores/validar';

  validate(payload: AuthorValidationPayload) {
    return this.http.post<AuthorValidationResponse>(this.apiUrl, payload);
  }
}
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { AuthResponse, Credentials, Persona } from '../models/library.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/auth';
  readonly user = signal<Persona | null>(this.restoreUser());
  readonly isAuthenticated = computed(() => !!this.user());
  readonly userName = computed(() => {
    const persona = this.user();
    return persona ? `${persona.nombre} ${persona.ap}`.trim() : 'Invitado';
  });
  readonly initials = computed(() => this.userName().split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase());

  login(credentials: Credentials) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(tap(response => {
      localStorage.setItem('biblioteca_token', response.token);
      localStorage.setItem('biblioteca_persona', JSON.stringify(response.persona));
      localStorage.setItem('biblioteca_fecha', response.fecha);
      this.user.set(response.persona);
    }));
  }

  updatePhoto(foto: string): void {
    const current = this.user();
    if (!current) return;
    const updated = { ...current, foto };
    this.user.set(updated);
    localStorage.setItem('biblioteca_persona', JSON.stringify(updated));
  }

  logout(): void {
    localStorage.removeItem('biblioteca_token');
    localStorage.removeItem('biblioteca_persona');
    localStorage.removeItem('biblioteca_fecha');
    this.user.set(null);
  }

  private restoreUser(): Persona | null {
    const value = localStorage.getItem('biblioteca_persona');
    if (!value) return null;
    try { return JSON.parse(value); } catch { return null; }
  }
}

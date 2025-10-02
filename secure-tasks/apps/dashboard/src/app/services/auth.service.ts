import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

function decodeJwt(token: string | null): any | null {
  if (!token) return null;
  const [, payload] = token.split('.');
  if (!payload) return null;
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  try { return JSON.parse(json); } catch { return null; }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  token = signal<string | null>(localStorage.getItem('jwt'));
  claims = computed(() => decodeJwt(this.token()));
  role = computed<('Owner' | 'Admin' | 'Viewer') | null>(() => this.claims()?.role || null);
  orgId = computed<string | null>(() => this.claims()?.orgId ?? null);

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/login`, { username, password });
  }

  setToken(jwt: string) {
    localStorage.setItem('jwt', jwt);
    this.token.set(jwt);
  }

  logout() {
    localStorage.removeItem('jwt');
    this.token.set(null);
  }
}

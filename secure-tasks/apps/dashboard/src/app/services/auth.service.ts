import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenKey = 'secure_tasks_token';
  private roleSig = signal<'Owner'|'Admin'|'Viewer'|'Unknown'>('Unknown');

  constructor(private http: HttpClient) {
    const t = this.getToken();
    if (t) this.roleSig.set(this.decodeRole(t) ?? 'Unknown');
  }

  login(username: string, password: string) {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/login`, { username, password });
  }

  refresh() {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/refresh`, {});
  }

  setToken(token: string) {
    localStorage.setItem(this.tokenKey, token);
    this.roleSig.set(this.decodeRole(token) ?? 'Unknown');
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    this.roleSig.set('Unknown');
  }

  role() {
    return this.roleSig();
  }

  private decodeRole(jwt: string): 'Owner'|'Admin'|'Viewer'|null {
    try {
      const [, payload] = jwt.split('.');
      const p = JSON.parse(atob(payload));
      return p?.role ?? null;
    } catch { return null; }
  }
}

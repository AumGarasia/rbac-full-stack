import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  token = signal<string | null>(localStorage.getItem('jwt'));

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

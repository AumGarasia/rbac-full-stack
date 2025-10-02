import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';

type Role = 'Owner' | 'Admin' | 'Viewer' | 'Unknown';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenKey = 'secure_tasks_token';
  private roleSig = signal<Role>('Unknown');

  // pre-emptive refresh settings
  private readonly skewMs = 30_000;       // tolerate up to 30s clock skew
  private readonly preemptMs = 60_000;    // refresh when < 60s remain
  private readonly jitterMs = 5_000;      // add a small random jitter
  private refreshTimer: any = null;

  // shared in-flight refresh (so multiple callers piggyback)
  private refreshInFlight$: Observable<string> | null = null;

  constructor(private http: HttpClient) {
    const t = this.getToken();
    if (t) {
      this.roleSig.set(this.decodeRole(t) ?? 'Unknown');
      this.scheduleRefreshFromToken(t);
    }
    // Refresh on tab focus if token is near expiry
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          const left = this.secondsLeft();
          if (left !== null && left * 1000 <= this.preemptMs + this.skewMs) {
            this.ensureRefresh().subscribe({ error: () => {/* swallow; interceptor will handle next 401 */} });
          }
        }
      });
    }
  }

  // ---- Public API used by the app / interceptor ----

  login(username: string, password: string) {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/login`, { username, password });
  }

  refresh(): Observable<{ access_token: string }> {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/refresh`, {});
  }

  setToken(token: string) {
    localStorage.setItem(this.tokenKey, token);
    this.roleSig.set(this.decodeRole(token) ?? 'Unknown');
    this.scheduleRefreshFromToken(token);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    this.roleSig.set('Unknown');
    this.clearTimer();
  }

  role() {
    return this.roleSig();
  }

  // Expose seconds left for debugging/UX if you want to show it
  secondsLeft(): number | null {
    const tok = this.getToken();
    const exp = tok ? this.decodeExp(tok) : null;
    if (!exp) return null;
    const msLeft = exp * 1000 - Date.now();
    return Math.max(0, Math.floor(msLeft / 1000));
  }

  // ---- Internal: pre-emptive refresh mechanics ----

  /** Ensure a single refresh observable for concurrent callers. */
  private ensureRefresh(): Observable<string> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.refresh().pipe(
        tap(({ access_token }) => this.setToken(access_token)),
        map(({ access_token }) => access_token),
        shareReplay(1),
        finalize(() => { this.refreshInFlight$ = null; })
      );
    }
    return this.refreshInFlight$;
  }

  /** Decode JWT payload’s exp (in seconds since epoch). */
  private decodeExp(jwt: string): number | null {
    try {
      const payload = JSON.parse(atob(jwt.split('.')[1]));
      return typeof payload?.exp === 'number' ? payload.exp : null;
    } catch { return null; }
  }

  /** Decode role from JWT for quick RBAC on FE. */
  private decodeRole(jwt: string): Role | null {
    try {
      const payload = JSON.parse(atob(jwt.split('.')[1]));
      const r = payload?.role as Role | undefined;
      return r ?? null;
    } catch { return null; }
  }

  private clearTimer() {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /** Schedule a refresh ~1 min before exp (minus skew, with jitter). */
  private scheduleRefreshFromToken(token: string) {
    this.clearTimer();

    const exp = this.decodeExp(token);
    if (!exp) return; // token might be opaque in dev; skip scheduling

    const now = Date.now();
    const expMs = exp * 1000;
    let delay = expMs - now - this.preemptMs - this.skewMs;

    // add a tiny jitter (0..jitterMs)
    delay -= Math.floor(Math.random() * this.jitterMs);

    if (delay <= 0) {
      // already near expiry → refresh soon
      delay = 1_000;
    }

    // Guard for SSR/non-browser
    if (typeof window === 'undefined') return;

    this.refreshTimer = setTimeout(() => {
      this.ensureRefresh().pipe(
        catchError(() => of(null)) // don’t crash the timer; interceptor will still handle 401s
      ).subscribe();
    }, delay);
  }
}

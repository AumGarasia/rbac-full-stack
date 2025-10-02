import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';
import { ToastService } from './toast.service';

let refreshInFlight$: Observable<string> | null = null;

function ensureRefresh$(auth: AuthService): Observable<string> {
  if (!refreshInFlight$) {
    refreshInFlight$ = auth.refresh().pipe(
      tap(({ access_token }) => auth.setToken(access_token)),
      map(({ access_token }) => access_token),
      shareReplay(1),
      finalize(() => { refreshInFlight$ = null; })
    );
  }
  return refreshInFlight$;
}

export const httpAuthInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const isAuthCall = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');
  const withBearer = (r: HttpRequest<unknown>) => {
    const tok = auth.getToken();
    return tok ? r.clone({ setHeaders: { Authorization: `Bearer ${tok}` } }) : r;
  };

  return next(withBearer(req)).pipe(
    catchError((err: unknown) => {
      const httpErr = err as HttpErrorResponse;
      if (!(httpErr instanceof HttpErrorResponse) || httpErr.status !== 401 || isAuthCall) {
        return throwError(() => err);
      }

      // → attempt silent refresh, then retry original request
      return ensureRefresh$(auth).pipe(
        switchMap(() => next(withBearer(req))),
        catchError((e) => {
          // Hard-expiry path: refresh failed (or retry failed)
          auth.logout();
          toast.error('Session expired. Please sign in again.');
          // Avoid navigation loops if already on /login
          const url = router.url || '';
          if (!url.startsWith('/login')) router.navigate(['/login']);
          return throwError(() => e);
        })
      );
    })
  );
};

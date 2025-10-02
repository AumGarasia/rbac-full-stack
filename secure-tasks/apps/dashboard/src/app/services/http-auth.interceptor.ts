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

// Shared refresh observable so multiple 401s piggy-back on one refresh call
let refreshInFlight$: Observable<string> | null = null;

function ensureRefresh$(auth: AuthService): Observable<string> {
  if (!refreshInFlight$) {
    refreshInFlight$ = auth.refresh().pipe(
      tap(({ access_token }) => auth.setToken(access_token)),
      map(({ access_token }) => access_token),
      // Make it multicasted for concurrent subscribers, and cache the single result
      shareReplay(1),
      // Always clear reference when done so a future refresh can start
      finalize(() => {
        refreshInFlight$ = null;
      })
    );
  }
  return refreshInFlight$;
}

export const httpAuthInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const auth = inject(AuthService);

  const isAuthCall =
    req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

  // Attach bearer token if present
  const withBearer = (r: HttpRequest<unknown>) => {
    const tok = auth.getToken();
    return tok ? r.clone({ setHeaders: { Authorization: `Bearer ${tok}` } }) : r;
  };

  return next(withBearer(req)).pipe(
    catchError((err: unknown) => {
      const httpErr = err as HttpErrorResponse;

      // If it's not a 401, or it's the login/refresh call itself, just bubble up
      if (!(httpErr instanceof HttpErrorResponse) || httpErr.status !== 401 || isAuthCall) {
        return throwError(() => err);
      }

      // Attempt one silent refresh, then retry the original request
      return ensureRefresh$(auth).pipe(
        switchMap(() => next(withBearer(req))),
        // If refresh or retry fails, log out and surface error
        catchError((e) => {
          auth.logout();
          return throwError(() => e);
        })
      );
    })
  );
};

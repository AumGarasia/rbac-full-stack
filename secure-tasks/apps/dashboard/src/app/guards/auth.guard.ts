import { inject } from '@angular/core';
import { CanMatchFn, Router, UrlSegment, Route } from '@angular/router';

export const canMatchAuth: CanMatchFn = (route: Route, segments: UrlSegment[]) => {
  const router = inject(Router);
  const token = localStorage.getItem('jwt');
  if (!token) {
    router.navigate(['/login'], { queryParams: { next: '/' + segments.map(s => s.path).join('/') } });
    return false;
  }
  return true;
};

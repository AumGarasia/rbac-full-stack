import { CanMatchFn, Route, UrlSegment } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const canMatchAdminOrOwner: CanMatchFn = (_: Route, __: UrlSegment[]) => {
  const role = inject(AuthService).role();
  return role === 'Admin' || role === 'Owner';
};

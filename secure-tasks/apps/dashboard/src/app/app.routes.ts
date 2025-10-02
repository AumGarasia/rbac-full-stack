import { Routes } from '@angular/router';
import { canMatchAuth } from './guards/auth.guard';
import { canMatchAdminOrOwner } from './guards/admin-or-owner.guard';

export const appRoutes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'tasks', canMatch: [canMatchAuth], loadComponent: () => import('./pages/tasks/tasks.component').then(m => m.TasksComponent) },
  { path: 'audit-logs', canMatch: [canMatchAuth, canMatchAdminOrOwner], loadComponent: () => import('./pages/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent),
  },{ path: '**', redirectTo: 'tasks' },
];
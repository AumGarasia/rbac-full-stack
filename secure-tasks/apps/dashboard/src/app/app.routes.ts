import { Routes } from '@angular/router';
import { canMatchAuth } from './guards/auth.guard';
import { canMatchAdminOrOwner } from './guards/admin-or-owner.guard';
import { ShellComponent } from './shell/shell.component';

export const appRoutes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'tasks',
      },
      {
        path: 'tasks',
        canMatch: [canMatchAuth],
        loadComponent: () => import('./pages/tasks/tasks.component').then(m => m.TasksComponent),
      },
      {
        path: 'audit-logs',
        canMatch: [canMatchAuth, canMatchAdminOrOwner],
        loadComponent: () => import('./pages/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent),
      },
      {
        path: 'users/new',
        canMatch: [canMatchAuth], // must be logged in; component itself checks admin/owner
        loadComponent: () =>
          import('./pages/add-user/add-user.component').then(m => m.AddUserComponent),
      }
    ],
  },
  { path: '**', redirectTo: 'tasks' },
];
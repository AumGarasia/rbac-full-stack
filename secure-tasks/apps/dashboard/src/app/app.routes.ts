import { Routes } from '@angular/router';
import { canMatchAuth } from './guards/auth.guard';

export const appRoutes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'tasks', canMatch: [canMatchAuth], loadComponent: () => import('./pages/tasks/tasks.component').then(m => m.TasksComponent) },
  { path: '**', redirectTo: 'tasks' },
];
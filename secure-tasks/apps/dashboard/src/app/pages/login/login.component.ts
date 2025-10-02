import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, FormsModule],
  template: `
  <div class="min-h-screen grid place-items-center bg-gray-50">
    <form class="w-full max-w-sm bg-white shadow-lg rounded-2xl p-6 space-y-4" (ngSubmit)="onSubmit()">
      <h1 class="text-xl font-semibold text-gray-800">Sign in</h1>
      <div class="space-y-1">
        <label class="text-sm text-gray-600">Username</label>
        <input class="w-full border rounded-xl px-3 py-2 outline-none focus:ring" [(ngModel)]="username" name="username" required />
      </div>
      <div class="space-y-1">
        <label class="text-sm text-gray-600">Password</label>
        <input type="password" class="w-full border rounded-xl px-3 py-2 outline-none focus:ring" [(ngModel)]="password" name="password" required />
      </div>
      <button class="w-full rounded-2xl py-2 bg-black text-white hover:opacity-90" [disabled]="submitting()">
        {{ submitting() ? 'Signing in…' : 'Sign in' }}
      </button>
      <p *ngIf="error()" class="text-red-600 text-sm">{{ error() }}</p>
      <p class="text-xs text-gray-500">Tip: Owner/Owner@123, Admin/Admin@123, Viewer/Viewer@123</p>
    </form>
  </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  username = '';
  password = '';
  submitting = signal(false);
  error = signal<string | null>(null);

  onSubmit() {
    this.submitting.set(true);
    this.error.set(null);
    this.auth.login(this.username, this.password).subscribe({
      next: (res) => {
        this.auth.setToken(res.access_token);
        const next = this.route.snapshot.queryParamMap.get('next') ?? '/tasks';
        this.router.navigate([next]);
      },
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Login failed');
        this.submitting.set(false);
      }
    });
  }
}

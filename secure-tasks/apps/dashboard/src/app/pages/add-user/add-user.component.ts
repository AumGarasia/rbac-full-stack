import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UsersService, UserRole } from '../../services/users.service';
import { AuthService } from '../../services/auth.service';

@Component({
  standalone: true,
  selector: 'app-add-user',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="min-h-screen bg-gray-50">
    <header class="flex items-center justify-between px-4 py-3 bg-white shadow">
      <h1 class="text-lg font-semibold">Add User</h1>
      <a routerLink="/tasks" class="px-3 py-1 rounded-xl border">Back</a>
    </header>

    <main class="p-4 max-w-lg mx-auto">
      <div *ngIf="error" class="mb-3 text-sm text-red-600">{{ error }}</div>
      <div *ngIf="ok" class="mb-3 text-sm text-green-700">
        User created: {{ ok.email }} ({{ ok.role }})
      </div>

      <form #f="ngForm" (ngSubmit)="submit(f)" class="space-y-3 bg-white rounded-2xl shadow p-4">
        <div>
          <label class="text-sm text-gray-600">Email</label>
          <input class="w-full border rounded-xl px-3 py-2" name="email" [(ngModel)]="email" required email />
        </div>

        <div>
          <label class="text-sm text-gray-600">Name (optional)</label>
          <input class="w-full border rounded-xl px-3 py-2" name="name" [(ngModel)]="name" />
        </div>

        <div>
          <label class="text-sm text-gray-600">Password</label>
          <input class="w-full border rounded-xl px-3 py-2" name="password" [(ngModel)]="password" required type="password" minlength="10" />
          <p class="text-xs text-gray-500 mt-1">Min 10 chars; include upper, lower, digit.</p>
        </div>

        <div>
          <label class="text-sm text-gray-600">Role</label>
          <select class="w-full border rounded-xl px-3 py-2" name="role" [(ngModel)]="role" required>
            <option value="Viewer">Viewer</option>
            <option value="Admin">Admin</option>
            <option value="Owner">Owner</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <button class="rounded-2xl px-4 py-2 bg-black text-white" [disabled]="loading">Create</button>
          <span *ngIf="loading" class="text-sm text-gray-500">Creating…</span>
        </div>
      </form>
    </main>
  </div>
  `,
})
export class AddUserComponent {
  private users = inject(UsersService);
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  name = '';
  password = '';
  role: UserRole = 'Viewer';

  loading = false;
  error: string | null = null;
  ok: { email: string; role: UserRole } | null = null;

  constructor() {
    // Simple client-side gate: redirect non-admins
    const r = this.auth.role();
    if (!(r === 'Admin' || r === 'Owner')) {
      this.router.navigate(['/tasks']);
    }
  }

  submit(f: NgForm) {
    if (this.loading || !f.valid) return;
    this.error = null; this.ok = null; this.loading = true;

    this.users.create({
      email: this.email.trim(),
      name: this.name.trim() || undefined,
      password: this.password,
      role: this.role,
    }).subscribe({
      next: (res) => {
        this.ok = { email: res.email, role: res.role };
        this.loading = false;
        // optional: reset form
        f.resetForm({ role: 'Viewer' });
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error?.message ?? 'Create failed';
      }
    });
  }
}

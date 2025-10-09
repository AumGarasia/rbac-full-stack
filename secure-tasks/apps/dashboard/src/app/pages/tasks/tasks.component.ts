import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDropListGroup, CdkDropList, CdkDragDrop, CdkDrag } from '@angular/cdk/drag-drop';
import { Router, RouterLink } from '@angular/router';

import { TaskStore } from '../../stores/task.store';
import { AuthService } from '../../services/auth.service';
import type { TaskDTO } from '@secure-tasks/data';
import { OrgService, Organization } from '../../services/org.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  standalone: true,
  selector: 'app-tasks',
  imports: [CommonModule, FormsModule, RouterLink, CdkDropListGroup, CdkDropList, CdkDrag],
  template: `
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <header class="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 shadow">
      <h1 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Secure Tasks</h1>
      <div class="flex items-center gap-2">
        <!-- Dark mode toggle -->
        <button
          class="flex items-center gap-2 px-3 py-1 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
          (click)="theme.toggle()"
          [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
          [title]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'">

          <!-- Icon -->
          <ng-container *ngIf="theme.isDark(); else sunIcon">
            <!-- Moon -->
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/>
            </svg>
          </ng-container>
          <ng-template #sunIcon>
            <!-- Sun -->
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 4a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Zm0-18a1 1 0 0 1-1-1V2a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Zm10 9a1 1 0 0 1-1 1h-1a1 1 0 1 1 0-2h1a1 1 0 0 1 1 1ZM4 12a1 1 0 0 1-1 1H2a1 1 0 1 1 0-2h1a1 1 0 0 1 1 1Zm14.95 6.95a1 1 0 0 1-1.41 0l-.71-.71a1 1 0 0 1 1.41-1.41l.71.71a1 1 0 0 1 0 1.41ZM7.17 7.17A1 1 0 0 1 5.76 5.76l.71-.71a1 1 0 0 1 1.41 1.41l-.71.71Zm10.61-1.41a1 1 0 0 1 0 1.41l-.71.71a1 1 0 1 1-1.41-1.41l.71-.71a1 1 0 0 1 1.41 0ZM7.17 16.83a1 1 0 0 1-1.41 1.41l-.71-.71a1 1 0 1 1 1.41-1.41l.71.71Z"/>
            </svg>
          </ng-template>

          <!-- Label: show on ≥sm screens -->
          <span class="hidden sm:inline">
            {{ theme.isDark() ? 'Dark' : 'Light' }}
          </span>
        </button>

        <!-- Admin/Owner only -->
        <a *ngIf="canEdit()"
          routerLink="/users/new"
          class="px-3 py-1 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700">
          Add User
        </a>

        <!-- Admin/Owner only -->
        <a *ngIf="canAudit()" routerLink="/audit-logs"
           class="px-3 py-1 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100">
          Audit Logs
        </a>

        <button class="px-3 py-1 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100" (click)="refresh()">Refresh</button>
        <button class="px-3 py-1 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100" (click)="logout()">Logout</button>
      </div>
    </header>

    <main class="p-4 space-y-4">
      <!-- Filter / Sort row -->
      <div class="flex flex-wrap items-end gap-3">
        <div class="min-w-[220px]">
          <label class="text-sm text-gray-600 dark:text-gray-300">Filter by Organization</label>
          <select
            class="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100"
            [ngModel]="filterOrgId()"
            name="filterOrg"
            (ngModelChange)="onFilterChange($event)">
            <option value="">All accessible</option>
            <option *ngFor="let o of orgs" [value]="o.id">{{ o.name }}</option>
          </select>
        </div>

        <div class="min-w-[200px]">
          <label class="text-sm text-gray-600 dark:text-gray-300">Sort by</label>
          <select
            class="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100"
            [(ngModel)]="sortBy"
            name="sortBy"
            (ngModelChange)="applySort()">
            <option value="createdAt">Created time</option>
            <option value="updatedAt">Updated time</option>
            <option value="title">Title</option>
            <option value="status">Status</option>
            <option value="category">Category</option>
          </select>
        </div>

        <div class="min-w-[120px]">
          <label class="text-sm text-gray-600 dark:text-gray-300">Direction</label>
          <select
            class="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100"
            [(ngModel)]="sortDir"
            name="sortDir"
            (ngModelChange)="applySort()">
            <option value="DESC">Desc</option>
            <option value="ASC">Asc</option>
          </select>
        </div>

        <span *ngIf="store.loading()" class="text-sm text-gray-500 dark:text-gray-400">Loading…</span>
        <span *ngIf="store.error()" class="text-sm text-red-600 dark:text-red-400">{{ store.error() }}</span>
      </div>

      <!-- Create row (Owner/Admin only) -->
      <form *ngIf="canEdit()" class="flex flex-wrap items-end gap-2" (ngSubmit)="create()">
        <div class="flex-1 min-w-[220px]">
          <label class="text-sm text-gray-600 dark:text-gray-300">Title</label>
          <input class="w-full border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100" [(ngModel)]="title" name="title" required />
        </div>

        <div>
          <label class="text-sm text-gray-600 dark:text-gray-300">Category</label>
          <select class="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100" [(ngModel)]="category" name="category">
            <option value="">(none)</option>
            <option>Work</option>
            <option>Personal</option>
          </select>
        </div>

        <div class="min-w-[220px]" *ngIf="canChooseOrg()">
          <label class="text-sm text-gray-600 dark:text-gray-300">Organization</label>
          <select class="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100" [(ngModel)]="selectedOrgId" name="orgId">
            <option value="">(my org)</option>
            <option *ngFor="let o of orgs" [value]="o.id">{{ o.name }}</option>
          </select>
        </div>

        <button class="rounded-2xl px-4 py-2 bg-black text-white dark:bg-gray-100 dark:text-gray-900">Add</button>
      </form>

      <!-- Board -->
      <div cdkDropListGroup class="grid md:grid-cols-3 gap-4">
        <!-- To do -->
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2 text-gray-900 dark:text-gray-100">To do</h2>
          <div
            cdkDropList
            [cdkDropListData]="store.todo()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'todo')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of store.todo(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50 dark:hover:bg-gray-700 border-gray-200 dark:border-gray-700">
              <div>
                <div class="font-medium text-gray-900 dark:text-gray-100">{{ t.title }}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600 dark:text-red-400" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <!-- In progress -->
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2 text-gray-900 dark:text-gray-100">In progress</h2>
          <div
            cdkDropList
            [cdkDropListData]="store.inProgress()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'in-progress')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of store.inProgress(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50 dark:hover:bg-gray-700 border-gray-200 dark:border-gray-700">
              <div>
                <div class="font-medium text-gray-900 dark:text-gray-100">{{ t.title }}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600 dark:text-red-400" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <!-- Done -->
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2 text-gray-900 dark:text-gray-100">Done</h2>
          <div
            cdkDropList
            [cdkDropListData]="store.done()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'done')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of store.done(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50 dark:hover:bg-gray-700 border-gray-200 dark:border-gray-700">
              <div>
                <div class="font-medium text-gray-900 dark:text-gray-100">{{ t.title }}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600 dark:text-red-400" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
  `,
})
export class TasksComponent implements OnInit {
  // services
  store = inject(TaskStore);
  auth = inject(AuthService);
  private router = inject(Router);
  private orgApi = inject(OrgService);
  theme = inject(ThemeService);

  // create/filter state
  title = '';
  category: 'Work' | 'Personal' | '' = '';

  orgs: Organization[] = [];
  selectedOrgId = '';                 // for CREATE (Owner/Admin)
  filterOrgId = signal<string>('');   // for FILTER (any role)

  // sorting (server-side)
  sortBy: 'createdAt'|'updatedAt'|'title'|'status'|'category' = 'createdAt';
  sortDir: 'ASC'|'DESC' = 'DESC';

  ngOnInit() {
    this.refresh(); // loads current page with current filters
    this.orgApi.list().subscribe({
      next: (xs: Organization[]) => { this.orgs = xs; },
      error: () => {}
    });
  }

  onFilterChange(nextId: string) {
    this.filterOrgId.set(nextId ?? '');
    this.store.setFilter({ orgId: this.filterOrgId() || undefined });
  }

  applySort() {
    this.store.setSort(this.sortBy, this.sortDir);
  }

  canEdit() {
    const r = this.auth.role();
    return r === 'Owner' || r === 'Admin';
  }

  /** Admin/Owner can see Audit Logs */
  canAudit() {
    const r = this.auth.role();
    return r === 'Owner' || r === 'Admin';
  }

  canChooseOrg() { return this.canEdit(); }

  refresh() { this.store.refresh(); }

  create() {
    if (!this.canEdit()) return;
    if (!this.title.trim()) return;
    const orgId = this.selectedOrgId || undefined;
    this.store.createMinimal(this.title.trim(), this.category || undefined, orgId);
    this.title = ''; this.category = '';
  }

  remove(t: TaskDTO) {
    if (!this.canEdit()) return;
    this.store.remove(t.id);
  }

  drop(ev: CdkDragDrop<TaskDTO[]>, status: 'todo'|'in-progress'|'done') {
    if (!this.canEdit()) return;
    // We don't reorder arrays locally; just persist the status change.
    const fromList = ev.previousContainer.data as TaskDTO[];
    const task = fromList?.[ev.previousIndex];
    if (task && task.status !== status) this.store.setStatus(task.id, status);
  }

  track = (_: number, t: TaskDTO) => t.id;

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDropListGroup, CdkDropList, CdkDragDrop, CdkDrag } from '@angular/cdk/drag-drop';
import { Router, RouterLink } from '@angular/router';

import { TaskStore } from '../../stores/task.store';
import { AuthService } from '../../services/auth.service';
import type { TaskDTO } from '@secure-tasks/data';
import { OrgService, Organization } from '../../services/org.service';

@Component({
  standalone: true,
  selector: 'app-tasks',
  imports: [CommonModule, FormsModule, RouterLink, CdkDropListGroup, CdkDropList, CdkDrag],
  template: `
  <div class="min-h-screen bg-gray-50">
    <header class="flex items-center justify-between px-4 py-3 bg-white shadow">
      <h1 class="text-lg font-semibold">Secure Tasks</h1>
      <div class="flex items-center gap-2">
        <a routerLink="/audit-logs" class="px-3 py-1 rounded-xl border">Audit Logs</a>
        <button class="px-3 py-1 rounded-xl border" (click)="refresh()">Refresh</button>
        <button class="px-3 py-1 rounded-xl border" (click)="logout()">Logout</button>
      </div>
    </header>

    <main class="p-4 space-y-4">
      <!-- Filter row -->
      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-[220px]">
          <label class="text-sm text-gray-600">Filter by Organization</label>
          <select
            class="border rounded-xl px-3 py-2"
            [ngModel]="filterOrgId()"
            name="filterOrg"
            (ngModelChange)="onFilterChange($event)">
            <option value="">All accessible</option>
            <option *ngFor="let o of orgs" [value]="o.id">{{ o.name }}</option>
          </select>
        </div>
        <span *ngIf="store.loading()" class="text-sm text-gray-500">Loading…</span>
        <span *ngIf="store.error()" class="text-sm text-red-600">{{ store.error() }}</span>
      </div>

      <!-- Create row (Owner/Admin only) -->
      <form *ngIf="canEdit()" class="flex flex-wrap items-end gap-2" (ngSubmit)="create()">
        <div class="flex-1 min-w-[220px]">
          <label class="text-sm text-gray-600">Title</label>
          <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="title" name="title" required />
        </div>

        <div>
          <label class="text-sm text-gray-600">Category</label>
          <select class="border rounded-xl px-3 py-2" [(ngModel)]="category" name="category">
            <option value="">(none)</option>
            <option>Work</option>
            <option>Personal</option>
          </select>
        </div>

        <div class="min-w-[220px]" *ngIf="canChooseOrg()">
          <label class="text-sm text-gray-600">Organization</label>
          <select class="border rounded-xl px-3 py-2" [(ngModel)]="selectedOrgId" name="orgId">
            <option value="">(my org)</option>
            <option *ngFor="let o of orgs" [value]="o.id">{{ o.name }}</option>
          </select>
        </div>

        <button class="rounded-2xl px-4 py-2 bg-black text-white">Add</button>
      </form>

      <!-- Board -->
      <div cdkDropListGroup class="grid md:grid-cols-3 gap-4">
        <!-- To do -->
        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">To do</h2>
          <div
            cdkDropList
            [cdkDropListData]="todo()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'todo')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of todo(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <!-- In progress -->
        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">In progress</h2>
          <div
            cdkDropList
            [cdkDropListData]="inProgress()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'in-progress')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of inProgress(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <!-- Done -->
        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">Done</h2>
          <div
            cdkDropList
            [cdkDropListData]="done()"
            [cdkDropListDisabled]="!canEdit()"
            (cdkDropListDropped)="drop($event, 'done')"
            class="min-h-[200px] space-y-2">
            <div
              *ngFor="let t of done(); trackBy: track"
              cdkDrag
              [cdkDragDisabled]="!canEdit()"
              class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button *ngIf="canEdit()" class="text-xs text-red-600" (click)="remove(t)">Delete</button>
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

  // create/filter state
  title = '';
  category: 'Work' | 'Personal' | '' = '';

  orgs: Organization[] = [];
  selectedOrgId = '';                 // for CREATE (Owner/Admin)
  filterOrgId = signal<string>('');   // for FILTER (any role)

  // FE-only filtering using normalized _orgId prepared by the store
  private filtered = computed<TaskDTO[]>(() => {
    const all = this.store.tasks() as any[];
    const f = this.filterOrgId();
    if (!f) return all as TaskDTO[];
    return all.filter((t) => t?._orgId === f) as TaskDTO[];
  });

  todo = computed(() => this.filtered().filter((t) => t.status === 'todo'));
  inProgress = computed(() => this.filtered().filter((t) => t.status === 'in-progress'));
  done = computed(() => this.filtered().filter((t) => t.status === 'done'));

  ngOnInit() {
    this.refresh(); // fetch all
    this.orgApi.list().subscribe({
      next: (xs: Organization[]) => { this.orgs = xs; },
      error: () => {}
    });
  }

  onFilterChange(nextId: string) {
    this.filterOrgId.set(nextId ?? '');
  }

  canEdit() {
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

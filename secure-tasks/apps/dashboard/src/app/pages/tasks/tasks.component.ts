import { Component, OnInit, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDropListGroup, CdkDropList, CdkDragDrop, moveItemInArray, transferArrayItem, CdkDrag } from '@angular/cdk/drag-drop';
import { TaskStore } from '../../stores/task.store';
import { AuthService } from '../../services/auth.service';
import type { TaskDTO } from '@secure-tasks/data';
import { Router } from '@angular/router';
import { OrgService, Organization } from '../../services/org.service';

@Component({
  standalone: true,
  selector: 'app-tasks',
  imports: [CommonModule, FormsModule, CdkDropListGroup, CdkDropList, CdkDrag],
  template: `
  <div class="min-h-screen bg-gray-50">
    <header class="flex items-center justify-between px-4 py-3 bg-white shadow">
      <h1 class="text-lg font-semibold">Secure Tasks</h1>
      <div class="flex items-center gap-2">
        <button class="px-3 py-1 rounded-xl border" (click)="refresh()">Refresh</button>
        <button class="px-3 py-1 rounded-xl border" (click)="logout()">Logout</button>
      </div>
    </header>

    <main class="p-4 space-y-4">
      <form class="flex flex-wrap items-end gap-2" (ngSubmit)="create()">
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

        <div *ngIf="canChooseOrg()" class="min-w-[220px]">
          <label class="text-sm text-gray-600">Organization</label>
          <select class="border rounded-xl px-3 py-2" [(ngModel)]="selectedOrgId" name="orgId">
            <option value="">(my org)</option>
            <option *ngFor="let o of orgs" [value]="o.id">{{ o.name }}</option>
          </select>
        </div>

        <button class="rounded-2xl px-4 py-2 bg-black text-white">Add</button>
        <span *ngIf="store.loading()" class="text-sm text-gray-500">Loading…</span>
        <span *ngIf="store.error()" class="text-sm text-red-600">{{ store.error() }}</span>
      </form>

      <div cdkDropListGroup class="grid md:grid-cols-3 gap-4">
        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">To do</h2>
          <div cdkDropList [cdkDropListData]="todo()" (cdkDropListDropped)="drop($event, 'todo')" class="min-h-[200px] space-y-2">
            <div *ngFor="let t of todo(); trackBy: track" cdkDrag class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button class="text-xs text-red-600" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">In progress</h2>
          <div cdkDropList [cdkDropListData]="inProgress()" (cdkDropListDropped)="drop($event, 'in-progress')" class="min-h-[200px] space-y-2">
            <div *ngFor="let t of inProgress(); trackBy: track" cdkDrag class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button class="text-xs text-red-600" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow p-3">
          <h2 class="font-semibold mb-2">Done</h2>
          <div cdkDropList [cdkDropListData]="done()" (cdkDropListDropped)="drop($event, 'done')" class="min-h-[200px] space-y-2">
            <div *ngFor="let t of done(); trackBy: track" cdkDrag class="p-3 border rounded-xl flex items-start justify-between hover:bg-gray-50">
              <div>
                <div class="font-medium">{{ t.title }}</div>
                <div class="text-xs text-gray-500">{{ t.category ?? '—' }}</div>
              </div>
              <button class="text-xs text-red-600" (click)="remove(t)">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
  `,
})

export class TasksComponent implements OnInit {
  store = inject(TaskStore);
  auth = inject(AuthService);
  private router = inject(Router);
  private orgApi = inject(OrgService);

  orgs: Organization[] = [];
  title = '';
  category: 'Work' | 'Personal' | '' = '';
  selectedOrgId: string = '';

  todo = this.store.todo;
  inProgress = this.store.inProgress;
  done = this.store.done;

  ngOnInit() {
    this.refresh();
    if (this.canChooseOrg()) {
      this.orgApi.list().subscribe({
        next: (xs: Organization[]) => { this.orgs = xs; },
        error: (_e: unknown) => { /* optional: surface error */ }
      });
    }
  }

  canChooseOrg() {
    const r = this.auth.role();
    return r === 'Owner' || r === 'Admin';
  }

  refresh() { this.store.refresh(); }

  create() {
    if (!this.title.trim()) return;
    const orgId = this.selectedOrgId || undefined; // empty -> backend uses my org
    this.store.createMinimal(this.title.trim(), this.category || undefined, orgId);
    this.title = ''; this.category = ''; /* keep selectedOrgId */
  }

  remove(t: TaskDTO) {
    this.store.remove(t.id);
  }

  drop(ev: CdkDragDrop<TaskDTO[]>, status: 'todo'|'in-progress'|'done') {
    // Move visually first for snappy UI; store will sync to server
    if (ev.previousContainer === ev.container) {
      moveItemInArray(ev.container.data, ev.previousIndex, ev.currentIndex);
    } else {
      transferArrayItem(ev.previousContainer.data, ev.container.data, ev.previousIndex, ev.currentIndex);
    }
    const task = ev.container.data[ev.currentIndex];
    if (task && task.status !== status) this.store.setStatus(task.id, status);
  }

  track = (_: number, t: TaskDTO) => t.id;

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

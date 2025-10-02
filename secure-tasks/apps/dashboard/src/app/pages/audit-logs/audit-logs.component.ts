import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditService, AuditLog } from '../../services/audit.service';

@Component({
  standalone: true,
  selector: 'app-audit-logs',
  imports: [CommonModule, FormsModule],
  template: `
  <div class="p-4 space-y-4">
    <h1 class="text-xl font-semibold">Audit Logs</h1>

    <form class="grid md:grid-cols-6 gap-3 items-end" (ngSubmit)="apply()">
      <div>
        <label class="text-sm text-gray-600">User ID</label>
        <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="userId" name="userId">
      </div>
      <div>
        <label class="text-sm text-gray-600">Action</label>
        <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="action" name="action" placeholder="CREATE_TASK">
      </div>
      <div>
        <label class="text-sm text-gray-600">Resource Type</label>
        <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="resourceType" name="resourceType" placeholder="Task">
      </div>
      <div>
        <label class="text-sm text-gray-600">Resource ID</label>
        <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="resourceId" name="resourceId">
      </div>
      <div>
        <label class="text-sm text-gray-600">From</label>
        <input type="datetime-local" class="w-full border rounded-xl px-3 py-2" [(ngModel)]="from" name="from">
      </div>
      <div>
        <label class="text-sm text-gray-600">To</label>
        <input type="datetime-local" class="w-full border rounded-xl px-3 py-2" [(ngModel)]="to" name="to">
      </div>
      <div class="md:col-span-3">
        <label class="text-sm text-gray-600">Search</label>
        <input class="w-full border rounded-xl px-3 py-2" [(ngModel)]="q" name="q" placeholder="fuzzy on action/resource">
      </div>
      <div class="flex gap-2 md:col-span-3">
        <button class="px-4 py-2 rounded-2xl bg-black text-white" type="submit">Apply</button>
        <button class="px-4 py-2 rounded-2xl border" type="button" (click)="reset()">Reset</button>
      </div>
    </form>

    <div class="flex items-center justify-between">
      <div class="text-sm text-gray-600">
        Showing {{items().length}} of {{total()}} — page {{(skip()/take())+1 | number:'1.0-0'}}
      </div>
      <div class="flex gap-2">
        <button class="px-3 py-1 rounded-xl border" (click)="prev()" [disabled]="skip()===0">Prev</button>
        <button class="px-3 py-1 rounded-xl border" (click)="next()" [disabled]="skip()+take()>=total()">Next</button>
        <select class="border rounded-xl px-2 py-1" [(ngModel)]="takeModel" name="take" (ngModelChange)="changeTake($event)">
          <option *ngFor="let n of [20,50,100,200]" [value]="n">{{n}} / page</option>
        </select>
      </div>
    </div>

    <div class="overflow-auto rounded-2xl border bg-white">
      <table class="min-w-full text-sm">
        <thead class="bg-gray-50">
          <tr>
            <th class="text-left p-2">Time</th>
            <th class="text-left p-2">User</th>
            <th class="text-left p-2">Action</th>
            <th class="text-left p-2">Resource</th>
            <th class="text-left p-2">Metadata</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of items(); trackBy: track">
            <td class="p-2 whitespace-nowrap">{{ row.timestamp | date:'short' }}</td>
            <td class="p-2">{{ row.userId }}</td>
            <td class="p-2">{{ row.action }}</td>
            <td class="p-2">{{ row.resourceType }}:{{ row.resourceId }}</td>
            <td class="p-2">
              <pre class="text-xs overflow-x-auto max-w-[420px]">{{ row.metadata | json }}</pre>
            </td>
          </tr>
          <tr *ngIf="!loading() && items().length===0">
            <td class="p-4 text-gray-500" colspan="5">No audit entries</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div *ngIf="error()" class="text-sm text-red-600">{{ error() }}</div>
  </div>
  `,
})
export class AuditLogsComponent implements OnInit {
  private api = inject(AuditService);

  // filters
  userId = '';
  action = '';
  resourceType = '';
  resourceId = '';
  from = ''; // datetime-local value
  to = '';
  q = '';

  // paging
  skip = signal(0);
  take = signal(50);
  takeModel = 50;

  // data
  items = signal<AuditLog[]>([]);
  total = signal(0);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit() { this.load(); }

  private isoOrEmpty(v: string) {
    return v ? new Date(v).toISOString() : '';
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.api.list({
      userId: this.userId || undefined,
      action: this.action || undefined,
      resourceType: this.resourceType || undefined,
      resourceId: this.resourceId || undefined,
      q: this.q || undefined,
      from: this.isoOrEmpty(this.from) || undefined,
      to: this.isoOrEmpty(this.to) || undefined,
      skip: this.skip(),
      take: this.take(),
    }).subscribe({
      next: (res) => { this.items.set(res.items); this.total.set(res.total); },
      error: (e) => { this.error.set('Failed to load audit logs'); },
      complete: () => this.loading.set(false),
    });
  }

  apply() { this.skip.set(0); this.load(); }
  reset() {
    this.userId = this.action = this.resourceType = this.resourceId = this.q = '';
    this.from = this.to = '';
    this.skip.set(0);
    this.take.set(50);
    this.takeModel = 50;
    this.load();
  }

  next() { if (this.skip() + this.take() < this.total()) { this.skip.update(s => s + this.take()); this.load(); } }
  prev() { if (this.skip() > 0) { this.skip.update(s => Math.max(0, s - this.take())); this.load(); } }
  changeTake(n: number) { this.take.set(+n); this.skip.set(0); this.load(); }

  track = (_: number, r: AuditLog) => r.id;
}

import { Injectable, signal, computed } from '@angular/core';
import type { TaskDTO } from '@secure-tasks/data';
import { TaskService, TaskListResponse } from '../services/task.service';

function resolveOrgId(t: any): string | null {
  return (
    t?._orgId ??
    t?.org?.id ??
    t?.organization?.id ??
    t?.orgId ??
    t?.organizationId ??
    t?.org_id ??
    t?.organization_id ??
    null
  );
}

type Status = '' | 'todo' | 'in-progress' | 'done';
type SortBy = 'createdAt'|'updatedAt'|'title'|'status'|'category';
type SortDir = 'ASC'|'DESC';

@Injectable({ providedIn: 'root' })
export class TaskStore {
  // data
  private _tasks = signal<TaskDTO[]>([]);
  private _total = signal(0);
  private _skip = signal(0);
  private _take = signal(50);
  private _sortBy: SortBy = 'createdAt';
  private _sortDir: SortDir = 'DESC';

  // ui state
  loading = signal(false);
  error = signal<string | null>(null);

  // filters (server-side)
  private _orgId: string | null = null;
  private _status: Status = '';
  private _q = '';

  // readonly views
  tasks = this._tasks.asReadonly;
  total = this._total.asReadonly;
  skip = this._skip.asReadonly;
  take = this._take.asReadonly;

  // derived lists over the *current page*
  todo = computed(() => this._tasks().filter(t => t.status === 'todo'));
  inProgress = computed(() => this._tasks().filter(t => t.status === 'in-progress'));
  done = computed(() => this._tasks().filter(t => t.status === 'done'));

  constructor(private api: TaskService) {}

  /** Public: reset paging and (re)apply filters */
  setFilter(p: { orgId?: string; status?: Status; q?: string }) {
    if (p.orgId !== undefined) this._orgId = p.orgId || null;
    if (p.status !== undefined) this._status = p.status || '';
    if (p.q !== undefined) this._q = p.q || '';
    this._skip.set(0);
    this.refresh();
  }

  /** Public: change page (skip/take) */
  setPage(skip: number, take = this._take()) {
    this._skip.set(Math.max(0, skip));
    this._take.set(Math.max(1, take));
    this.refresh();
  }

  setSort(sortBy: SortBy, sortDir: SortDir) {
    this._sortBy = sortBy;
    this._sortDir = sortDir;
    this._skip.set(0);
    this.refresh();
  }

  /** Fetch from API with current filters & paging */
  refresh() {
    this.loading.set(true);
    this.error.set(null);
    this.api.list({
      orgId: this._orgId ?? undefined,
      status: this._status || undefined,
      q: this._q || undefined,
      skip: this._skip(),
      take: this._take(),
      sortBy: this._sortBy,
      sortDir: this._sortDir,
    }).subscribe({
      next: (res) => {
        const items = (res.items ?? []).map((t: any) => ({ ...t, _orgId: resolveOrgId(t) }));
        this._tasks.set(items as TaskDTO[]);
        this._total.set(res.total ?? items.length);
        this._skip.set(res.skip ?? 0);
        this._take.set(res.take ?? this._take());
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Load failed');
        this.loading.set(false);
      },
    });
  }

  /** Create, then refresh current page to stay consistent with server paging */
  createMinimal(title: string, category?: 'Work' | 'Personal', orgId?: string) {
    const body: any = { title, status: 'todo' as const };
    if (category) body.category = category;
    if (orgId) body.orgId = orgId;

    this.api.create(body).subscribe({
      next: () => this.refresh(),
      error: (e) => this.error.set(e?.error?.message ?? 'Create failed'),
    });
  }

  /** Update, then refresh */
  setStatus(id: string, status: 'todo' | 'in-progress' | 'done') {
    this.api.update(id, { status }).subscribe({
      next: () => this.refresh(),
      error: (e) => this.error.set(e?.error?.message ?? 'Update failed'),
    });
  }

  /** Delete, then refresh (keeps paging accurate) */
  remove(id: string) {
    this.api.remove(id).subscribe({
      next: () => this.refresh(),
      error: (e) => this.error.set(e?.error?.message ?? 'Delete failed'),
    });
  }
}

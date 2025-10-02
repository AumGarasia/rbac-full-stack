import { Injectable, signal, computed } from '@angular/core';
import type { TaskDTO } from '@secure-tasks/data';
import { TaskService } from '../services/task.service';

function resolveOrgId(t: any): string | null {
  // Normalize all likely shapes into ONE field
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

@Injectable({ providedIn: 'root' })
export class TaskStore {
  tasks = signal<TaskDTO[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  // derived lists over *all* fetched tasks (component applies its own FE filter)
  todo = computed(() => this.tasks().filter(t => t.status === 'todo'));
  inProgress = computed(() => this.tasks().filter(t => t.status === 'in-progress'));
  done = computed(() => this.tasks().filter(t => t.status === 'done'));

  constructor(private api: TaskService) {}

  refresh() {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (xs) => {
        // Normalize once: attach _orgId to every task
        const normalized = xs.map((t: any) => ({ ...t, _orgId: resolveOrgId(t) }));
        this.tasks.set(normalized as TaskDTO[]);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Load failed');
        this.loading.set(false);
      },
    });
  }

  createMinimal(title: string, category?: 'Work'|'Personal', orgId?: string) {
    const body: any = { title, status: 'todo' as const };
    if (category) body.category = category;
    if (orgId) body.orgId = orgId;

    this.api.create(body).subscribe({
      next: (t: any) => {
        const withOrg = { ...t, _orgId: resolveOrgId(t) };
        this.tasks.set([withOrg, ...this.tasks()]);
      },
      error: (e) => this.error.set(e?.error?.message ?? 'Create failed'),
    });
  }

  setStatus(id: string, status: 'todo'|'in-progress'|'done') {
    this.api.update(id, { status }).subscribe({
      next: (t: any) => {
        const updated = { ...t, _orgId: resolveOrgId(t) };
        this.tasks.set(this.tasks().map(x => (x.id === id ? updated : x)));
      },
      error: (e) => this.error.set(e?.error?.message ?? 'Update failed'),
    });
  }

  remove(id: string) {
    this.api.remove(id).subscribe({
      next: () => this.tasks.set(this.tasks().filter(x => x.id !== id)),
      error: (e) => this.error.set(e?.error?.message ?? 'Delete failed'),
    });
  }
}

import { Injectable, signal, computed } from '@angular/core';
import type { TaskDTO } from '@secure-tasks/data';
import { TaskService } from '../services/task.service';

@Injectable({ providedIn: 'root' })
export class TaskStore {
  tasks = signal<TaskDTO[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  todo = computed(() => this.tasks().filter(t => t.status === 'todo'));
  inProgress = computed(() => this.tasks().filter(t => t.status === 'in-progress'));
  done = computed(() => this.tasks().filter(t => t.status === 'done'));

  constructor(private api: TaskService) {}

  async refresh() {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (xs) => { this.tasks.set(xs); this.loading.set(false); },
      error: (e) => { this.error.set(e?.error?.message ?? 'Load failed'); this.loading.set(false); }
    });
  }

  createMinimal(title: string, category?: 'Work'|'Personal', orgId?: string) {
    const body: any = { title, category, status: 'todo' as const };
    if (orgId) body.orgId = orgId;
    this.api.create(body).subscribe({
      next: (t) => this.tasks.set([t, ...this.tasks()]),
      error: (e) => this.error.set(e?.error?.message ?? 'Create failed'),
    });
  }

  setStatus(id: string, status: 'todo'|'in-progress'|'done') {
    this.api.update(id, { status }).subscribe({
      next: (t) => this.tasks.set(this.tasks().map(x => x.id === id ? t : x)),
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

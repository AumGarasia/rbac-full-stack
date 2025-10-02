import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import type { TaskDTO } from '@secure-tasks/data';

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.get<TaskDTO[]>(`${environment.apiBase}/tasks`);
  }

  create(body: Partial<TaskDTO> & { orgId?: string }) {
    return this.http.post<TaskDTO>(`${environment.apiBase}/tasks`, body);
  }

  update(id: string, body: Partial<TaskDTO>) {
    return this.http.put<TaskDTO>(`${environment.apiBase}/tasks/${id}`, body);
  }

  remove(id: string) {
    return this.http.delete<{ ok: boolean }>(`${environment.apiBase}/tasks/${id}`);
  }
}

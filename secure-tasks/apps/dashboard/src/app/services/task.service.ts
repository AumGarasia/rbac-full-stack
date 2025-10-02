import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import type { TaskDTO } from '@secure-tasks/data';
import { Observable } from 'rxjs';

export type TaskListResponse = { items: TaskDTO[]; total: number; skip: number; take: number; };

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient) {}

  list(opts: {
    orgId?: string; status?: string; q?: string;
    skip?: number; take?: number;
    sortBy?: 'createdAt'|'updatedAt'|'title'|'status'|'category';
    sortDir?: 'ASC'|'DESC';
  }): Observable<TaskListResponse> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(opts)) {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    }
    return this.http.get<TaskListResponse>(`${environment.apiBase}/tasks`, { params });
  }  

  create(body: Partial<TaskDTO> & { orgId?: string }): Observable<TaskDTO> {
    return this.http.post<TaskDTO>(`${environment.apiBase}/tasks`, body);
  }

  update(id: string, body: Partial<TaskDTO>): Observable<TaskDTO> {
    return this.http.put<TaskDTO>(`${environment.apiBase}/tasks/${id}`, body);
  }

  remove(id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${environment.apiBase}/tasks/${id}`);
  }
}

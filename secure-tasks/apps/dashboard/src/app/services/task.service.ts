import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import type { TaskDTO } from '@secure-tasks/data';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient) {}

  list(orgId?: string) {
    const params = orgId ? new HttpParams({ fromObject: { orgId } }) : undefined;
    return this.http.get<TaskDTO[]>(`${environment.apiBase}/tasks`, { params });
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

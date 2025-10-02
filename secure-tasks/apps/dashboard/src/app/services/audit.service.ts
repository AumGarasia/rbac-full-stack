import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

export type AuditLog = {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: any | null;
  timestamp: string;
};

export type AuditListResponse = {
  items: AuditLog[];
  total: number;
  skip: number;
  take: number;
};

@Injectable({ providedIn: 'root' })
export class AuditService {
  constructor(private http: HttpClient) {}

  list(opts: {
    userId?: string;
    action?: string;
    resourceType?: string;
    resourceId?: string;
    from?: string;      // ISO
    to?: string;        // ISO
    q?: string;
    skip?: number;
    take?: number;
  }): Observable<AuditListResponse> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(opts)) {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    }
    return this.http.get<AuditListResponse>(`${environment.apiBase}/audit-logs`, { params });
  }
}

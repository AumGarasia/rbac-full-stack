import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

export interface Organization {
  id: string;
  name: string;
  parentId?: string | null;
}

@Injectable({ providedIn: 'root' })
export class OrgService {
  constructor(private http: HttpClient) {}

  list(): Observable<Organization[]> {
    return this.http.get<Organization[]>(`${environment.apiBase}/orgs`);
  }
}

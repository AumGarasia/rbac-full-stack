import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import {
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';

import { TasksComponent } from './tasks.component';
import { AuthService } from '../../services/auth.service';
import { OrgService } from '../../services/org.service';
import { TaskStore } from '../../stores/task.store';

// ---- Lightweight stubs so we don't hit real network/state ----
class AuthServiceAdminStub {
  role() { return 'Admin'; }
  logout() {}
}
class AuthServiceViewerStub {
  role() { return 'Viewer'; }
  logout() {}
}
class OrgServiceStub {
  list() {
    return {
      subscribe: ({ next }: { next: (xs: any[]) => void }) => next([]),
    } as any;
  }
}
class TaskStoreStub {
  loading = () => false;
  error = () => null;
  todo = () => [];
  inProgress = () => [];
  done = () => [];
  refresh() {}
  createMinimal() {}
  setStatus() {}
  remove() {}
  tasks = () => [];
}

describe('TasksComponent', () => {
  it('creates', async () => {
    await TestBed.configureTestingModule({
      imports: [TasksComponent, RouterTestingModule],
      providers: [
        // Provide Angular HttpClient for AuthService (prevents NG0201)
        provideHttpClient(withInterceptorsFromDi()),
        { provide: AuthService, useClass: AuthServiceAdminStub },
        { provide: OrgService, useClass: OrgServiceStub },
        { provide: TaskStore, useClass: TaskStoreStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TasksComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('viewer cannot edit', async () => {
    await TestBed.configureTestingModule({
      imports: [TasksComponent, RouterTestingModule],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        { provide: AuthService, useClass: AuthServiceViewerStub },
        { provide: OrgService, useClass: OrgServiceStub },
        { provide: TaskStore, useClass: TaskStoreStub },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TasksComponent);
    const cmp = fixture.componentInstance;
    expect(cmp['canEdit']()).toBe(false);
  });
});

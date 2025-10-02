import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';

@Component({
  standalone: true,
  selector: 'app-toasts',
  imports: [CommonModule],
  template: `
  <div class="fixed top-3 right-3 z-50 flex flex-col gap-2 w-[min(92vw,360px)]">
    <div *ngFor="let t of toast.toasts(); trackBy: track"
         class="rounded-xl shadow px-3 py-2 text-sm border"
         [class.bg-white]="t.type==='info'"
         [class.bg-green-50]="t.type==='success'"
         [class.bg-red-50]="t.type==='error'"
         [class.border-gray-200]="t.type==='info'"
         [class.border-green-200]="t.type==='success'"
         [class.border-red-200]="t.type==='error'">
      <div class="flex items-start gap-2">
        <span class="font-semibold"
              [class.text-gray-700]="t.type==='info'"
              [class.text-green-700]="t.type==='success'"
              [class.text-red-700]="t.type==='error'">
          {{ t.type === 'info' ? 'Info' : (t.type === 'success' ? 'Success' : 'Error') }}
        </span>
        <span class="text-gray-700">{{ t.text }}</span>
        <button class="ml-auto text-xs text-gray-500 hover:text-gray-700" (click)="toast.dismiss(t.id)">✕</button>
      </div>
    </div>
  </div>
  `,
})
export class ToastsComponent {
  toast = inject(ToastService);
  track = (_: number, t: { id: number }) => t.id;
}

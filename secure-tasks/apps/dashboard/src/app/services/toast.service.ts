import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'error';
export interface Toast {
  id: number;
  type: ToastType;
  text: string;
  ttlMs: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private _toasts = signal<Toast[]>([]);
  toasts = this._toasts.asReadonly();

  private nextId = 1;

  show(text: string, type: ToastType = 'info', ttlMs = 3000) {
    const id = this.nextId++;
    const t: Toast = { id, type, text, ttlMs };
    this._toasts.update(xs => [t, ...xs]);
    setTimeout(() => this.dismiss(id), ttlMs);
  }

  info(text: string, ttlMs = 3000)   { this.show(text, 'info', ttlMs); }
  success(text: string, ttlMs = 3000){ this.show(text, 'success', ttlMs); }
  error(text: string, ttlMs = 4000)  { this.show(text, 'error', ttlMs); }

  dismiss(id: number) {
    this._toasts.update(xs => xs.filter(x => x.id !== id));
  }

  clear() { this._toasts.set([]); }
}

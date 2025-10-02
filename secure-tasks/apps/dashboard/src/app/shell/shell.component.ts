import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { ToastsComponent } from '../pages/toasts/toasts.component';

@Component({
  standalone: true,
  selector: 'app-shell',
  imports: [CommonModule, RouterOutlet, ToastsComponent],
  template: `
    <!-- Your global layout can go here if you want -->
    <router-outlet></router-outlet>
    <app-toasts></app-toasts>
  `,
})
export class ShellComponent {}

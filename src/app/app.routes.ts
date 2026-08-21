import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/ui/app-shell.component').then((m) => m.AppShellComponent),
  },
];

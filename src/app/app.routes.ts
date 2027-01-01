import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/ui/app-shell.component').then((m) => m.AppShellComponent),
  },
  {
    path: 'settings/ai',
    loadComponent: () =>
      import('./features/ai-settings/ui/ai-settings.component').then((m) => m.AiSettingsComponent),
  },
];

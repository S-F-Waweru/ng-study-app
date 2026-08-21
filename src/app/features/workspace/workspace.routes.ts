import { Routes } from '@angular/router';

export const workspaceRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/workspace-list.component').then((m) => m.WorkspaceListComponent),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./ui/workspace-detail.component').then((m) => m.WorkspaceDetailComponent),
  },
];

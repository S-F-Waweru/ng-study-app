import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · StudyApp',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    title: 'Create account · StudyApp',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  // the API's emails link to these three paths (AuthService.FrontendLink)
  {
    path: 'forgot-password',
    title: 'Reset password · StudyApp',
    loadComponent: () =>
      import('./features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    title: 'Reset password · StudyApp',
    loadComponent: () =>
      import('./features/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'confirm-email',
    title: 'Confirm email · StudyApp',
    loadComponent: () =>
      import('./features/auth/confirm-email.component').then((m) => m.ConfirmEmailComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    title: 'StudyApp',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/ui/app-shell.component').then((m) => m.AppShellComponent),
  },
  {
    path: 'account',
    title: 'Account · StudyApp',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/account.component').then((m) => m.AccountComponent),
  },
  {
    path: 'settings/appearance',
    title: 'Appearance · StudyApp',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/ui/theme-settings.component').then((m) => m.ThemeSettingsComponent),
  },
  {
    path: 'settings/ai',
    title: 'AI settings · StudyApp',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/ai-settings/ui/ai-settings.component').then((m) => m.AiSettingsComponent),
  },
  {
    path: 'settings/invites',
    title: 'Invite people · StudyApp',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/auth/invites.component').then((m) => m.InvitesComponent),
  },
  { path: '**', redirectTo: '' },
];

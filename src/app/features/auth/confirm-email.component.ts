import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { AuthService } from '../../core/auth/auth.service';
import { AuthPageComponent } from './auth-page.component';

@Component({
  selector: 'app-confirm-email',
  imports: [AuthPageComponent, RouterLink, HlmButtonImports],
  template: `
    @switch (state()) {
      @case ('working') {
        <app-auth-page heading="Confirming your email…" />
      }
      @case ('done') {
        <app-auth-page heading="Email confirmed" intro="Your account is ready.">
          <a hlmBtn routerLink="/" class="w-full">{{
            auth.isAuthenticated() ? 'Open StudyApp' : 'Sign in'
          }}</a>
        </app-auth-page>
      }
      @case ('failed') {
        <app-auth-page heading="We couldn't confirm your email" [intro]="error()">
          <p class="text-sm">Sign in to ask for a new confirmation email.</p>
          <a hlmBtn routerLink="/login" class="w-full">Go to sign in</a>
        </app-auth-page>
      }
    }
  `,
})
export class ConfirmEmailComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly state = signal<'working' | 'done' | 'failed'>('working');
  protected readonly error = signal('');

  async ngOnInit() {
    const userId = this.params.get('userId');
    const token = this.params.get('token');
    try {
      if (!userId || !token)
        throw new Error('This link is incomplete. Open the full link from your email.');
      await this.auth.confirmEmail(userId, token);
      // pick up the confirmed flag when already signed in
      if (this.auth.isAuthenticated()) await this.auth.refresh().catch(() => undefined);
      this.state.set('done');
    } catch (error) {
      this.error.set((error as Error).message);
      this.state.set('failed');
    }
  }
}

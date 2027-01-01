import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { AuthService } from '../../core/auth/auth.service';
import { AuthPageComponent } from './auth-page.component';
import { PASSWORD_HINT, newPasswordValidators } from './password-rules';

@Component({
  selector: 'app-reset-password',
  imports: [
    AuthPageComponent,
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    @if (done()) {
      <app-auth-page heading="Password changed" intro="You were signed out on every device.">
        <a hlmBtn routerLink="/login" class="w-full">Sign in</a>
      </app-auth-page>
    } @else if (!email || !token) {
      <app-auth-page
        heading="This link is incomplete"
        intro="Open the full link from your email, or ask for a new one."
      >
        <a hlmBtn routerLink="/forgot-password" class="w-full">Get a new link</a>
      </app-auth-page>
    } @else {
      <app-auth-page heading="Choose a new password" [intro]="'For ' + email">
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <input type="email" class="hidden" autocomplete="username" [value]="email" readonly />
          <div class="space-y-1.5">
            <label hlmLabel for="password">New password</label>
            <input
              hlmInput
              id="password"
              type="password"
              formControlName="password"
              autocomplete="new-password"
            />
            <p
              class="text-xs"
              [class]="
                form.controls.password.touched && form.controls.password.invalid
                  ? 'text-destructive'
                  : 'text-muted-foreground'
              "
            >
              {{ hint }}
            </p>
          </div>
          @if (error(); as message) {
            <p role="alert" class="text-sm text-destructive">{{ message }}</p>
            <a
              routerLink="/forgot-password"
              class="text-sm text-primary underline underline-offset-2"
              >Get a new link</a
            >
          }
          <button hlmBtn type="submit" class="w-full" [disabled]="busy()">
            {{ busy() ? 'Saving…' : 'Change password' }}
          </button>
        </form>
      </app-auth-page>
    }
  `,
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly email = this.params.get('email');
  protected readonly token = this.params.get('token');
  protected readonly hint = PASSWORD_HINT;
  protected readonly form = inject(NonNullableFormBuilder).group({
    password: ['', newPasswordValidators],
  });
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.email || !this.token) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.resetPassword(this.email, this.token, this.form.getRawValue().password);
      this.done.set(true);
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}

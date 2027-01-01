import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { AuthService } from '../../core/auth/auth.service';
import { AuthPageComponent } from './auth-page.component';

@Component({
  selector: 'app-forgot-password',
  imports: [
    AuthPageComponent,
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    <app-auth-page
      heading="Reset your password"
      intro="Enter your email and we'll send you a reset link."
    >
      @if (notice(); as message) {
        <p role="status" class="text-sm text-success">{{ message }}</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div class="space-y-1.5">
            <label hlmLabel for="email">Email</label>
            <input
              hlmInput
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
            />
          </div>
          @if (error(); as message) {
            <p role="alert" class="text-sm text-destructive">{{ message }}</p>
          }
          <button hlmBtn type="submit" class="w-full" [disabled]="busy()">
            {{ busy() ? 'Sending…' : 'Send reset link' }}
          </button>
        </form>
      }
      <p class="text-center text-sm">
        <a routerLink="/login" class="text-primary underline underline-offset-2">Back to sign in</a>
      </p>
    </app-auth-page>
  `,
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: [
      inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '',
      [Validators.required, Validators.email],
    ],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected async submit() {
    if (this.form.invalid) {
      this.error.set('Enter a valid email address.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      this.notice.set(
        (await this.auth.forgotPassword(this.form.getRawValue().email.trim())).message,
      );
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}

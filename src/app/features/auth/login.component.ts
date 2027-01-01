import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/services/api.service';
import { AuthPageComponent } from './auth-page.component';

@Component({
  selector: 'app-login',
  imports: [
    AuthPageComponent,
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    <app-auth-page heading="Sign in" intro="Pick up where you left off.">
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div class="space-y-1.5">
          <label hlmLabel for="email">Email</label>
          <input hlmInput id="email" type="email" formControlName="email" autocomplete="username" />
        </div>
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label hlmLabel for="password">Password</label>
            <a
              routerLink="/forgot-password"
              class="text-xs text-primary underline underline-offset-2"
              >Forgot password?</a
            >
          </div>
          <input
            hlmInput
            id="password"
            type="password"
            formControlName="password"
            autocomplete="current-password"
          />
        </div>

        @if (error(); as message) {
          <p role="alert" class="text-sm text-destructive">{{ message }}</p>
        }
        @if (needsConfirmation()) {
          <button
            hlmBtn
            type="button"
            variant="outline"
            class="w-full"
            (click)="resend()"
            [disabled]="busy()"
          >
            Send the confirmation email again
          </button>
        }
        @if (notice(); as message) {
          <p role="status" class="text-sm text-success">{{ message }}</p>
        }

        <button hlmBtn type="submit" class="w-full" [disabled]="busy()">
          {{ busy() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
      <p class="text-center text-sm text-muted-foreground">
        New here?
        <a routerLink="/register" class="text-primary underline underline-offset-2"
          >Create an account</a
        >
      </p>
    </app-auth-page>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly needsConfirmation = signal(false);

  protected async submit() {
    this.notice.set(null);
    this.needsConfirmation.set(false);
    if (this.form.invalid) {
      this.error.set('Enter your email and password.');
      return;
    }
    const { email, password } = this.form.getRawValue();
    await this.run(async () => {
      await this.auth.login(email.trim(), password);
      await this.router.navigateByUrl(this.returnUrl());
    });
  }

  protected async resend() {
    await this.run(async () => {
      this.notice.set(
        (await this.auth.resendConfirmation(this.form.getRawValue().email.trim())).message,
      );
      this.needsConfirmation.set(false);
    });
  }

  private async run(work: () => Promise<void>) {
    this.busy.set(true);
    this.error.set(null);
    try {
      await work();
    } catch (error) {
      this.error.set((error as Error).message);
      this.needsConfirmation.set(error instanceof ApiError && error.statusCode === 403);
    } finally {
      this.busy.set(false);
    }
  }

  /** In-app paths only, so a crafted link cannot send people to another site after sign-in. */
  private returnUrl(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && /^\/(?![/\\])/.test(url) ? url : '/';
  }
}

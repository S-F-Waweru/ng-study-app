import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { DialogHelperService } from '../../shared/services/dialog-helper.service';
import { PASSWORD_HINT, newPasswordValidators } from './password-rules';

@Component({
  selector: 'app-account',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    <div class="min-h-dvh bg-background">
      <header
        class="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur"
      >
        <a routerLink="/" hlmBtn variant="ghost" size="icon" aria-label="Back to workspaces">
          <lucide-icon [img]="ArrowLeft" class="h-4 w-4" />
        </a>
        <h1 class="font-display text-lg font-semibold text-foreground">Account</h1>
      </header>

      <main class="mx-auto w-full max-w-xl space-y-6 p-4 pb-16 sm:p-6">
        <section class="space-y-3 rounded-lg border border-border bg-card p-4">
          <div>
            <h2 class="text-lg font-medium text-card-foreground">{{ auth.displayName() }}</h2>
            <p class="break-all text-sm text-muted-foreground">{{ auth.user()?.email }}</p>
          </div>
          @if (auth.user()?.emailConfirmed) {
            <p class="text-sm text-success">Email confirmed</p>
          } @else {
            <div class="flex flex-wrap items-center gap-3">
              <p class="text-sm text-warning">Your email isn't confirmed yet.</p>
              <button hlmBtn size="sm" variant="outline" (click)="resend()" [disabled]="busy()">
                Send confirmation email
              </button>
            </div>
          }
        </section>

        <section class="space-y-4 rounded-lg border border-border bg-card p-4">
          <div>
            <h2 class="text-lg font-medium text-card-foreground">Change password</h2>
            <p class="text-xs text-muted-foreground">Your other devices will be signed out.</p>
          </div>
          <form [formGroup]="form" (ngSubmit)="changePassword()" class="space-y-4">
            <input
              type="email"
              class="hidden"
              autocomplete="username"
              [value]="auth.user()?.email ?? ''"
              readonly
            />
            <div class="space-y-1.5">
              <label hlmLabel for="current">Current password</label>
              <input
                hlmInput
                id="current"
                type="password"
                formControlName="current"
                autocomplete="current-password"
              />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="next">New password</label>
              <input
                hlmInput
                id="next"
                type="password"
                formControlName="next"
                autocomplete="new-password"
              />
              <p
                class="text-xs"
                [class]="
                  form.controls.next.touched && form.controls.next.invalid
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                "
              >
                {{ hint }}
              </p>
            </div>
            @if (error(); as message) {
              <p role="alert" class="text-sm text-destructive">{{ message }}</p>
            }
            <button hlmBtn type="submit" [disabled]="busy()">Change password</button>
          </form>
        </section>

        <section
          class="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4"
        >
          <div class="min-w-0 flex-1">
            <h2 class="text-lg font-medium text-card-foreground">Sign out everywhere</h2>
            <p class="text-xs text-muted-foreground">
              Ends every session, including this one. Devices already open can take up to 15
              minutes.
            </p>
          </div>
          <button hlmBtn variant="outline" (click)="signOutEverywhere()" [disabled]="busy()">
            Sign out everywhere
          </button>
        </section>
      </main>
    </div>
  `,
})
export class AccountComponent {
  protected readonly auth = inject(AuthService);
  private readonly dialogs = inject(DialogHelperService);

  protected readonly ArrowLeft = ArrowLeft;
  protected readonly hint = PASSWORD_HINT;
  protected readonly form = inject(NonNullableFormBuilder).group({
    current: ['', Validators.required],
    next: ['', newPasswordValidators],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async changePassword() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { current, next } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.changePassword(current, next);
      this.form.reset();
      toast.success('Password changed');
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async resend() {
    const email = this.auth.user()?.email;
    if (!email) return;
    await this.attempt(async () => {
      toast.success((await this.auth.resendConfirmation(email)).message);
    });
  }

  protected async signOutEverywhere() {
    const confirmed = await this.dialogs.confirm({
      title: 'Sign out everywhere',
      message: 'You will need to sign in again on every device, including this one.',
    });
    if (confirmed) await this.attempt(() => this.auth.logoutEverywhere());
  }

  private async attempt(work: () => Promise<void>) {
    this.busy.set(true);
    try {
      await work();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}

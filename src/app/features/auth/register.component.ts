import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { RegistrationMode } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { AuthPageComponent } from './auth-page.component';
import { PASSWORD_HINT, newPasswordValidators } from './password-rules';

@Component({
  selector: 'app-register',
  imports: [
    AuthPageComponent,
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    @if (sentTo(); as email) {
      <app-auth-page
        heading="Check your email"
        [intro]="'We sent a confirmation link to ' + email + '.'"
      >
        <p class="text-sm">Open the link to finish creating your account, then sign in.</p>
        <a hlmBtn routerLink="/login" class="w-full">Go to sign in</a>
      </app-auth-page>
    } @else if (blocked(); as reason) {
      <app-auth-page [heading]="reason.heading" [intro]="reason.text">
        <a hlmBtn routerLink="/login" class="w-full">Go to sign in</a>
      </app-auth-page>
    } @else if (mode()) {
      <app-auth-page
        heading="Create your account"
        [intro]="
          mode() === 'Setup' && !invite
            ? 'Set up this StudyApp with the admin email address. Everyone else needs an invitation.'
            : 'Keep your notes, documents and sketches in one place.'
        "
      >
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div class="space-y-1.5">
            <label hlmLabel for="displayName">Name (optional)</label>
            <input hlmInput id="displayName" formControlName="displayName" autocomplete="name" />
          </div>
          <div class="space-y-1.5">
            <label hlmLabel for="email">Email</label>
            <input
              hlmInput
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              [readonly]="!!invite"
            />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <p class="text-xs text-destructive">Enter a valid email address.</p>
            }
          </div>
          <div class="space-y-1.5">
            <label hlmLabel for="password">Password</label>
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
          }
          <button hlmBtn type="submit" class="w-full" [disabled]="busy()">
            {{ busy() ? 'Creating account…' : 'Create account' }}
          </button>
        </form>
        <p class="text-center text-sm text-muted-foreground">
          Already have an account?
          <a routerLink="/login" class="text-primary underline underline-offset-2">Sign in</a>
        </p>
      </app-auth-page>
    }
  `,
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  /** From the invitation link: `/register?email=…&invite=…` */
  protected readonly invite = this.params.get('invite');
  protected readonly mode = signal<RegistrationMode | null>(null);
  protected readonly blocked = computed(() => {
    if (this.mode() === 'Closed')
      return { heading: 'Sign-up is closed', text: 'New accounts are closed right now.' };
    if (this.mode() === 'InviteOnly' && !this.invite)
      return {
        heading: 'You need an invitation',
        text: 'StudyApp accounts are by invitation. Ask the person who runs it to invite you, then open the link they send.',
      };
    return null;
  });

  protected readonly hint = PASSWORD_HINT;
  protected readonly form = inject(NonNullableFormBuilder).group({
    displayName: ['', Validators.maxLength(100)],
    email: [this.params.get('email') ?? '', [Validators.required, Validators.email]],
    password: ['', newPasswordValidators],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sentTo = signal<string | null>(null);

  constructor() {
    // if the check fails, show the form: the server decides anyway and explains a refusal
    this.auth.registrationMode().then(
      (mode) => this.mode.set(mode),
      () => this.mode.set('Open'),
    );
  }

  protected async submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { displayName, email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    try {
      const outcome = await this.auth.register(email.trim(), password, displayName.trim() || null, this.invite);
      if (outcome === 'confirm-email') this.sentTo.set(email.trim());
      else await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}

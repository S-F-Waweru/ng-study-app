import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { LucideAngularModule, Trash2 } from 'lucide-angular';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { DialogHelperService } from '../../shared/services/dialog-helper.service';
import { SettingsPageComponent } from '../../shared/ui/settings-page.component';

interface Invite {
  id: string;
  email: string;
  createdAtUtc: string;
  expiresAtUtc: string;
  usedAtUtc: string | null;
}

/** Admin page: StudyApp accounts are created by invitation. */
@Component({
  selector: 'app-invites',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    LucideAngularModule,
    SettingsPageComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  template: `
    <app-settings-page heading="Invite people">
      <section class="paper-card">
        <div>
          <h2>New invitation</h2>
          <p class="text-sm text-muted-foreground">
            The link works once, only for this email address, and expires in 7 days.
          </p>
        </div>
        <form [formGroup]="form" (ngSubmit)="create()" class="space-y-4">
          <div class="space-y-1.5">
            <label hlmLabel for="invite-email">Email</label>
            <input hlmInput id="invite-email" type="email" formControlName="email" autocomplete="off" />
          </div>
          @if (error(); as message) {
            <p role="alert" class="text-sm text-destructive">{{ message }}</p>
          }
          <button hlmBtn type="submit" [disabled]="busy()">Create invitation</button>
        </form>

        @if (created(); as invite) {
          <div role="status" class="space-y-2 rounded-xl bg-secondary p-4">
            <p class="break-words text-sm">
              Send this link to <strong>{{ invite.email }}</strong>. You can't see it again after leaving this page.
            </p>
            <div class="flex gap-2">
              <input hlmInput class="min-w-0 flex-1" readonly aria-label="Invitation link" [value]="invite.link" (focus)="$any($event.target).select()" />
              <button hlmBtn type="button" variant="outline" (click)="copy(invite.link)">Copy</button>
            </div>
          </div>
        }
      </section>

      <section class="paper-card">
        <h2>Invitations</h2>
        <ul class="space-y-1">
          @for (invite of invites(); track invite.id) {
            <li class="flex items-center gap-3">
              <div class="min-w-0 flex-1">
                <p class="break-all">{{ invite.email }}</p>
                <p class="text-sm text-muted-foreground">
                  @if (invite.usedAtUtc) {
                    Joined {{ invite.usedAtUtc | date: 'mediumDate' }}
                  } @else if (expired(invite)) {
                    Expired {{ invite.expiresAtUtc | date: 'mediumDate' }}
                  } @else {
                    Waiting, expires {{ invite.expiresAtUtc | date: 'mediumDate' }}
                  }
                </p>
              </div>
              @if (!invite.usedAtUtc) {
                <button hlmBtn variant="ghost" size="icon" type="button" title="Delete invitation" [attr.aria-label]="'Delete the invitation for ' + invite.email" [disabled]="busy()" (click)="remove(invite)">
                  <lucide-icon [img]="Trash2" class="h-4 w-4" />
                </button>
              }
            </li>
          } @empty {
            <li class="text-sm text-muted-foreground">{{ loaded() ? 'Nobody has been invited yet.' : 'Loading…' }}</li>
          }
        </ul>
      </section>
    </app-settings-page>
  `,
})
export class InvitesComponent {
  private readonly api = inject(ApiService);
  private readonly dialogs = inject(DialogHelperService);

  protected readonly Trash2 = Trash2;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly invites = signal<Invite[]>([]);
  protected readonly created = signal<{ email: string; link: string } | null>(null);
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.run(() => this.load());
  }

  protected expired(invite: Invite): boolean {
    return new Date(invite.expiresAtUtc).getTime() < Date.now();
  }

  protected async create() {
    if (this.form.invalid) {
      this.error.set('Enter a valid email address.');
      return;
    }
    await this.run(async () => {
      const { email } = this.form.getRawValue();
      const result = await firstValueFrom(
        this.api.post<{ invite: Invite; link: string }>('/invites', { email: email.trim() }),
      );
      this.created.set({ email: result.invite.email, link: result.link });
      this.form.reset();
      await this.load();
    });
  }

  protected async remove(invite: Invite) {
    const confirmed = await this.dialogs.confirm({
      title: 'Delete invitation',
      message: `The link sent to ${invite.email} will stop working.`,
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;
    await this.run(async () => {
      await firstValueFrom(this.api.delete<void>(`/invites/${invite.id}`));
      if (this.created()?.email === invite.email) this.created.set(null);
      await this.load();
    });
  }

  protected async copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy. Select the link and copy it yourself.');
    }
  }

  private async load() {
    this.invites.set(await firstValueFrom(this.api.get<Invite[]>('/invites')));
    this.loaded.set(true);
  }

  private async run(work: () => Promise<void>) {
    this.busy.set(true);
    this.error.set(null);
    try {
      await work();
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}

import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bot, Layers, LucideAngularModule, Moon, Palette, Sun, UserPlus } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';

/** Icon rail on the left edge: workspaces and settings on top, light/dark at the bottom. */
@Component({
  selector: 'app-nav-rail',
  imports: [LucideAngularModule, RouterLink],
  host: { class: 'flex shrink-0 flex-col justify-between' },
  template: `
    <nav aria-label="App" class="tray flex-col">
      <button
        type="button"
        class="tray-item xl:hidden"
        aria-label="Open workspaces"
        title="Workspaces"
        aria-controls="workspace-sidebar"
        [attr.aria-expanded]="listOpen()"
        (click)="toggleList.emit()"
      >
        <lucide-icon [img]="Layers" class="h-5 w-5" />
      </button>
      @if (auth.isAdmin()) {
        <a routerLink="/settings/ai" class="tray-item" aria-label="AI settings" title="AI settings">
          <lucide-icon [img]="Bot" class="h-5 w-5" />
        </a>
        <a routerLink="/settings/invites" class="tray-item" aria-label="Invite people" title="Invite people">
          <lucide-icon [img]="UserPlus" class="h-5 w-5" />
        </a>
      }
      <a routerLink="/settings/appearance" class="tray-item" aria-label="Appearance" title="Appearance">
        <lucide-icon [img]="Palette" class="h-5 w-5" />
      </a>
    </nav>

    <div role="group" aria-label="Color mode" class="tray flex-col">
      <button type="button" class="tray-item" [class.is-active]="!theme.isDark()" [attr.aria-pressed]="!theme.isDark()" aria-label="Light" title="Light" (click)="theme.setMode('light')">
        <lucide-icon [img]="Sun" class="h-5 w-5" />
      </button>
      <button type="button" class="tray-item" [class.is-active]="theme.isDark()" [attr.aria-pressed]="theme.isDark()" aria-label="Dark" title="Dark" (click)="theme.setMode('dark')">
        <lucide-icon [img]="Moon" class="h-5 w-5" />
      </button>
    </div>
  `,
})
export class NavRailComponent {
  readonly listOpen = input.required<boolean>();
  readonly toggleList = output<void>();
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly Bot = Bot;
  protected readonly Layers = Layers;
  protected readonly Moon = Moon;
  protected readonly Palette = Palette;
  protected readonly Sun = Sun;
  protected readonly UserPlus = UserPlus;
}

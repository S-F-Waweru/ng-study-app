import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { BrnSonnerToaster } from '@spartan-ng/brain/sonner';
import { WorkspaceListComponent } from './features/workspace/ui/workspace-list.component';
import { WorkspaceSidebarListComponent } from './features/workspace/ui/workspace-sidebar-list.component';
import { ThemeService } from './core/theme/theme.service';
import { ThemeSettingsComponent } from './shared/ui/theme-settings.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    BrnSonnerToaster,
    ThemeSettingsComponent

  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('ng-study-app');
  private readonly theme = inject(ThemeService)
}

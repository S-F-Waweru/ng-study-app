import { Component, inject } from '@angular/core';
import { LucideAngularModule, Folder, Layers } from 'lucide-angular';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import { WorkspaceSidebarComponent } from './workspace-sidebar.component';
import { SubmoduleTabsComponent } from './submodule-tabs.component';
import { ActiveScopeStore } from '../../core/store/active-scope.store';


@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [WorkspaceSidebarComponent, SubmoduleTabsComponent, LucideAngularModule, SketchBorderDirective],
  template: `
    <div class="flex h-screen bg-background bg-art-wash">
      <aside
        class="w-64 border-r border-border shrink-0 bg-sidebar text-sidebar-foreground rule-sidebar"
        appSketchBorder="right"
        [sketchStrokeWidth]="1.6"
        [sketchRoughness]="0.9"
      >
        <app-workspace-sidebar />
      </aside>

      <main class="flex-1 flex flex-col min-w-0">
        <header
          class="flex items-center gap-2 border-b border-sidebar-border bg-sidebar px-4 py-3 rule-sidebar"
          appSketchBorder="underline"
          [sketchStrokeWidth]="1.6"
          [sketchRoughness]="0.8"
        >
          @if (activeScope.hasActiveScope()) {
            <lucide-icon
              [img]="activeScope.scope()?.scopeType === 'Folder' ? Folder : Layers"
              class="w-4 h-4 text-primary"
            />
            <h1 class="font-display text-lg font-semibold text-foreground">{{ activeScope.label() }}</h1>
          } @else {
            <h1 class="font-display text-sm text-muted-foreground">
              Select or create a workspace to get started
            </h1>
          }
        </header>

        <div class="flex-1 overflow-hidden">
          @if (activeScope.hasActiveScope()) {
            <app-submodule-tabs />
          }
        </div>
      </main>
    </div>
  `,
})
export class AppShellComponent {
  protected readonly activeScope = inject(ActiveScopeStore);
  protected readonly Folder = Folder;
  protected readonly Layers = Layers;
}

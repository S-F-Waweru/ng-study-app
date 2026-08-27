import { Component, inject } from '@angular/core';
import { LucideAngularModule, Folder, Layers } from 'lucide-angular';
import { WorkspaceSidebarComponent } from './workspace-sidebar.component';
import { SubmoduleTabsComponent } from './submodule-tabs.component';
import { ActiveScopeStore } from '../../core/store/active-scope.store';


@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [WorkspaceSidebarComponent, SubmoduleTabsComponent, LucideAngularModule],
  template: `
    <div class="flex h-screen bg-background">
      <aside class="w-64 border-r border-border shrink-0">
        <app-workspace-sidebar />
      </aside>

      <main class="flex-1 flex flex-col min-w-0">
        <header class="flex items-center gap-2 border-b border-border px-4 py-3">
          @if (activeScope.hasActiveScope()) {
            <lucide-icon
              [img]="activeScope.scope()?.scopeType === 'Folder' ? Folder : Layers"
              class="w-4 h-4 text-primary"
            />
            <h1 class="text-sm font-medium text-foreground">{{ activeScope.label() }}</h1>
          } @else {
            <h1 class="text-sm text-muted-foreground">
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

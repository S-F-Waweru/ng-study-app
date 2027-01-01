import { Component, effect, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Folder, Layers, Menu } from 'lucide-angular';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import { WorkspaceSidebarComponent } from './workspace-sidebar.component';
import { SubmoduleTabsComponent } from './submodule-tabs.component';
import { ActiveScopeStore } from '../../core/store/active-scope.store';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    HlmButtonImports,
    WorkspaceSidebarComponent,
    SubmoduleTabsComponent,
    LucideAngularModule,
    SketchBorderDirective,
  ],
  host: { '(document:keydown.escape)': 'sidebarOpen.set(false)' },
  template: `
    <div class="flex h-dvh bg-background bg-art-wash">
      @if (sidebarOpen()) {
        <div
          class="fixed inset-0 z-30 bg-foreground/40 md:hidden"
          (click)="sidebarOpen.set(false)"
          aria-hidden="true"
        ></div>
      }
      <!-- hidden (not just moved) when closed, so its controls leave the tab order -->
      <!-- positioned by a wrapper because the sketch border forces its own host to be relative -->
      <div
        id="workspace-sidebar"
        class="shrink-0 max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40"
        [class.max-md:hidden]="!sidebarOpen()"
      >
        <aside
          class="h-full w-64 max-w-[85vw] border-r border-border shrink-0 bg-sidebar text-sidebar-foreground rule-sidebar"
          appSketchBorder="right"
          [sketchStrokeWidth]="1.6"
          [sketchRoughness]="0.9"
        >
          <app-workspace-sidebar />
        </aside>
      </div>

      <main class="flex-1 flex flex-col min-w-0">
        <header
          class="flex items-center gap-2 border-b border-sidebar-border bg-sidebar px-4 py-3 rule-sidebar"
          appSketchBorder="underline"
          [sketchStrokeWidth]="1.6"
          [sketchRoughness]="0.8"
        >
          <button
            hlmBtn
            variant="ghost"
            size="icon"
            class="shrink-0 md:hidden"
            aria-label="Open workspaces"
            aria-controls="workspace-sidebar"
            [attr.aria-expanded]="sidebarOpen()"
            (click)="sidebarOpen.set(true)"
          >
            <lucide-icon [img]="Menu" class="h-5 w-5" />
          </button>
          @if (activeScope.hasActiveScope()) {
            <lucide-icon
              [img]="activeScope.scope()?.scopeType === 'Folder' ? Folder : Layers"
              class="w-4 h-4 shrink-0 text-primary"
            />
            <h1 class="font-display truncate text-lg font-semibold text-foreground">
              {{ activeScope.label() }}
            </h1>
          } @else {
            <h1 class="font-display text-sm text-muted-foreground">No workspace open</h1>
          }
        </header>

        <div class="flex-1 overflow-hidden">
          @if (activeScope.hasActiveScope()) {
            <app-submodule-tabs />
          } @else {
            <div class="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div class="space-y-1">
                <p class="font-display text-2xl font-semibold text-foreground">
                  Open a workspace to start studying
                </p>
                <p class="max-w-md text-sm text-muted-foreground">
                  A workspace holds the notes, documents and sketches for one subject, and a chat
                  that can read them.
                </p>
              </div>
              <button hlmBtn class="md:hidden" (click)="sidebarOpen.set(true)">
                Choose a workspace
              </button>
            </div>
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
  protected readonly Menu = Menu;
  protected readonly sidebarOpen = signal(false);

  constructor() {
    // picking a workspace or folder is the reason the drawer was opened
    effect(() => {
      this.activeScope.scope();
      this.sidebarOpen.set(false);
    });
  }
}

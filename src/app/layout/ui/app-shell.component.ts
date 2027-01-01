import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { Folder, Layers, LogOut, LucideAngularModule, Menu } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { ActiveScopeStore } from '../../core/store/active-scope.store';
import { ChatPanelComponent } from '../../features/chat/ui/chat-panel.component';
import { DocumentPanelComponent } from '../../features/document/ui/document-panel.component';
import { NotePanelComponent } from '../../features/note/ui/note-panel.component';
import { ScribblePanelComponent } from '../../features/scribble/ui/scribble-panel.component';
import { AppLogoComponent } from '../../shared/ui/app-logo.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { NavRailComponent } from './nav-rail.component';
import { SubmoduleTabsComponent, Tab } from './submodule-tabs.component';
import { WorkspaceSidebarComponent } from './workspace-sidebar.component';

/**
 * The app frame. Phones: header, content, tab bar at the bottom. From `md`: a floating
 * panel with the tabs centred on top and an icon rail. From `xl` the workspace list stays open;
 * below that it is a drawer.
 */
@Component({
  selector: 'app-shell',
  imports: [
    AppLogoComponent,
    ChatPanelComponent,
    DocumentPanelComponent,
    EmptyStateComponent,
    HlmButtonImports,
    LucideAngularModule,
    NavRailComponent,
    NotePanelComponent,
    RouterLink,
    ScribblePanelComponent,
    SubmoduleTabsComponent,
    WorkspaceSidebarComponent,
  ],
  host: { '(document:keydown.escape)': 'drawerOpen.set(false)' },
  template: `
    <div class="h-dvh bg-backdrop md:p-3 xl:p-5">
      <div class="lift-3 relative flex h-full flex-col overflow-hidden bg-frame md:rounded-[2rem]">
        <header class="flex h-16 shrink-0 items-center gap-2 px-3 md:h-20 md:px-5">
          <div class="tray md:hidden">
            <button
              type="button"
              class="tray-item"
              aria-label="Open workspaces"
              aria-controls="workspace-sidebar"
              [attr.aria-expanded]="drawerOpen()"
              (click)="drawerOpen.set(true)"
            >
              <lucide-icon [img]="Menu" class="h-5 w-5" />
            </button>
          </div>
          <app-logo class="hidden md:block" />
          <p class="min-w-0 flex-1 truncate px-1 text-xl font-medium md:hidden">{{ title() }}</p>
          <div class="tray md:ml-auto">
            <a
              routerLink="/account"
              class="flex h-10 min-w-10 items-center justify-center rounded-lg bg-accent px-2 font-semibold uppercase text-accent-foreground"
              [attr.aria-label]="'Account: ' + auth.displayName()"
              [title]="auth.user()?.email"
            >
              {{ auth.displayName().charAt(0) }}
            </a>
            <button type="button" class="tray-item max-md:hidden" aria-label="Sign out" title="Sign out" (click)="auth.logout()">
              <lucide-icon [img]="LogOut" class="h-5 w-5" />
            </button>
          </div>
        </header>

        <div class="flex min-h-0 flex-1 gap-3 md:px-5 md:pb-5">
          <app-nav-rail class="max-md:hidden" [listOpen]="drawerOpen()" (toggleList)="drawerOpen.set(!drawerOpen())" />

          @if (drawerOpen()) {
            <div class="absolute inset-0 z-30 bg-black/35 xl:hidden" (click)="drawerOpen.set(false)" aria-hidden="true"></div>
          }
          <!-- hidden (not just moved) when closed, so its controls leave the tab order -->
          <aside
            id="workspace-sidebar"
            aria-label="Workspaces"
            class="surface shrink-0 overflow-hidden max-xl:lift-3 max-xl:absolute max-xl:inset-y-3 max-xl:left-3 max-xl:z-40 max-xl:w-80 max-xl:max-w-[85vw] xl:w-64 2xl:w-72"
            [class.max-xl:hidden]="!drawerOpen()"
          >
            <app-workspace-sidebar />
          </aside>

          <main class="flex min-w-0 flex-1 flex-col">
            @if (activeScope.hasActiveScope()) {
              <h1 class="flex shrink-0 items-center gap-3 truncate px-1 pb-3 text-4xl max-md:sr-only [@media(max-height:42rem)]:hidden">
                <span class="truncate pb-1">{{ title() }}</span>
                @if (activeScope.scope()?.scopeType === 'Folder') {
                  <lucide-icon [img]="Folder" class="h-6 w-6 shrink-0 text-muted-foreground" aria-label="Folder" />
                }
              </h1>
              <div class="min-h-0 flex-1" role="tabpanel">
                @switch (tab()) {
                  @case ('notes') { <app-note-panel /> }
                  @case ('documents') { <app-document-panel /> }
                  @case ('scribbles') { <app-scribble-panel /> }
                  @case ('chat') { <app-chat-panel /> }
                }
              </div>
            } @else {
              <app-empty-state
                class="h-full"
                [icon]="Layers"
                heading="Open a workspace to start studying"
                text="A workspace holds the notes, documents and sketches for one subject, and a chat that can read them."
              >
                <button hlmBtn class="xl:hidden" (click)="drawerOpen.set(true)">Choose a workspace</button>
              </app-empty-state>
            }
          </main>
        </div>

        @if (activeScope.hasActiveScope()) {
          <app-submodule-tabs
            class="shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:absolute md:left-1/2 md:top-4 md:-translate-x-1/2 md:p-0 max-md:[@media(max-height:26rem)]:hidden"
            [(tab)]="tab"
          />
        }
      </div>
    </div>
  `,
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly activeScope = inject(ActiveScopeStore);
  protected readonly Folder = Folder;
  protected readonly Layers = Layers;
  protected readonly LogOut = LogOut;
  protected readonly Menu = Menu;

  protected readonly tab = signal<Tab>('notes');
  protected readonly drawerOpen = signal(false);

  constructor() {
    // picking a workspace or folder is the reason the drawer was opened
    effect(() => {
      this.activeScope.scope();
      this.drawerOpen.set(false);
    });
  }

  protected title(): string {
    return this.activeScope.hasActiveScope() ? (this.activeScope.label() ?? '') : 'StudyApp';
  }
}

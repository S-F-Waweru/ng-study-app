import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { LucideAngularModule, Bot, CircleUser, Layers, LogOut, Pencil, Plus } from 'lucide-angular';
import { firstValueFrom } from 'rxjs';
import { WorkspaceStore } from '../../features/workspace/data-access/workspace.store';
import { UpdateWorkspaceRequest, Workspace } from '../../features/workspace/data-access/workspace.model';
import {
  WorkspaceSettingsContext,
  WorkspaceSettingsDialogComponent,
} from '../../features/workspace/ui/workspace-settings-dialog.component';
import { FolderTreeComponent } from '../../features/folder/ui/folder-tree.component';
import { AuthService } from '../../core/auth/auth.service';
import { ActiveScopeStore } from '../../core/store/active-scope.store';
import { DialogHelperService } from '../../shared/services/dialog-helper.service';
import { ThemeSettingsComponent } from '../../shared/ui/theme-settings.component';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

@Component({
  selector: 'app-workspace-sidebar',
  standalone: true,
  imports: [
    HlmButtonImports,
    LucideAngularModule,
    FolderTreeComponent,
    RouterLink,
    ThemeSettingsComponent,
    SketchBorderDirective,
  ],
  template: `
    <div class="flex h-full flex-col">
      <!-- notebook cover: a tilted handwritten wordmark over a pencil rule -->
      <div
        class="shrink-0 border-b border-sidebar-border px-3 py-3 rule-sidebar"
        appSketchBorder="underline"
        [sketchStrokeWidth]="1.6"
        [sketchRoughness]="0.8"
      >
        <span
          class="font-display inline-block -rotate-1 rounded-[2px] bg-accent/80 px-1.5 text-2xl font-bold leading-none tracking-wide text-sidebar-foreground"
        >
          StudyApp
        </span>
      </div>

      <div class="flex-1 overflow-y-auto p-2 space-y-1">
        <div class="flex items-center justify-between px-1 py-1">
          <span class="section-label">Workspaces</span>
          <button hlmBtn variant="ghost" size="icon" aria-label="New workspace" title="New workspace" (click)="createWorkspace()">
            <lucide-icon [img]="Plus" class="w-4 h-4" />
          </button>
        </div>

        @for (workspace of store.workspaces(); track workspace.id) {
          <div>
            <div class="flex items-center gap-1">
              <button
                (click)="select(workspace.id, workspace.name)"
                class="flex-1 min-w-0 flex items-center gap-2 rounded-sm border-l-2 border-transparent px-2 py-1.5 text-sm text-left"
                [class.border-primary]="expandedId() === workspace.id"
                [class.bg-accent]="expandedId() === workspace.id"
              >
                <lucide-icon [img]="Layers" class="w-4 h-4 text-primary shrink-0" />
                <span class="truncate text-sm text-foreground">{{ workspace.name }}</span>
              </button>
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                class="shrink-0"
                [attr.aria-label]="'Workspace settings for ' + workspace.name"
                (click)="editWorkspace(workspace)"
              >
                <lucide-icon [img]="Pencil" class="w-3.5 h-3.5" />
              </button>
            </div>

            @if (expandedId() === workspace.id) {
              <div class="ml-2 mt-1">
                <app-folder-tree [workspaceId]="workspace.id" />
              </div>
            }
          </div>
        } @empty {
          @if (store.loading()) {
            <p class="px-1 text-xs text-muted-foreground">Loading…</p>
          } @else if (store.error(); as error) {
            <p class="px-1 text-xs text-destructive">{{ error }}</p>
            <button hlmBtn size="sm" variant="outline" (click)="store.load()">Try again</button>
          } @else {
            <p class="px-1 pb-2 text-sm text-muted-foreground">No workspaces yet. Create one for each subject you study.</p>
            <button hlmBtn size="sm" (click)="createWorkspace()">Create a workspace</button>
          }
        }
      </div>

      <div
        class="shrink-0 border-t border-sidebar-border p-2 space-y-2 rule-sidebar"
        appSketchBorder="top"
        [sketchStrokeWidth]="1.6"
        [sketchRoughness]="0.8"
      >
        <app-theme-settings />

        @if (auth.isAdmin()) {
          <a
            routerLink="/settings/ai"
            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <lucide-icon [img]="Bot" class="w-4 h-4" />
            AI settings
          </a>
        }

        <div class="flex items-center gap-1">
          <a
            routerLink="/account"
            class="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
            [title]="'Account: ' + auth.user()?.email"
          >
            <lucide-icon [img]="CircleUser" class="h-4 w-4 shrink-0" />
            <span class="truncate">{{ auth.displayName() }}</span>
          </a>
          <button hlmBtn variant="ghost" size="icon" aria-label="Sign out" title="Sign out" (click)="auth.logout()">
            <lucide-icon [img]="LogOut" class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class WorkspaceSidebarComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  protected readonly auth = inject(AuthService);
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly dialogService = inject(HlmDialogService);
  private readonly dialogs = inject(DialogHelperService);

  protected readonly expandedId = signal<string | null>(null);
  protected readonly Plus = Plus;
  protected readonly Layers = Layers;
  protected readonly Pencil = Pencil;
  protected readonly Bot = Bot;
  protected readonly CircleUser = CircleUser;
  protected readonly LogOut = LogOut;

  ngOnInit() {
    this.store.load();
  }

  select(id: string, name: string) {
    this.expandedId.set(id);
    this.activeScope.setScope({ scopeId: id, scopeType: 'Workspace' }, name);
  }

  async createWorkspace() {
    const name = await this.dialogs.promptText({ title: 'New workspace', label: 'Name' });
    if (name) this.store.create({ name });
  }

  async editWorkspace(workspace: Workspace) {
    const ref = this.dialogService.open<UpdateWorkspaceRequest | null, WorkspaceSettingsContext>(
      WorkspaceSettingsDialogComponent,
      { context: { workspace } },
    );
    const request = await firstValueFrom(ref.closed$);
    if (request) {
      this.store.update({ id: workspace.id, request });
      // keep the shell header label in sync when the edited workspace is the active scope
      if (this.activeScope.scope()?.scopeId === workspace.id) {
        this.activeScope.setScope({ scopeId: workspace.id, scopeType: 'Workspace' }, request.name);
      }
    }
  }
}

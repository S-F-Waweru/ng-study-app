import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { LucideAngularModule, Bot, CircleUser, Layers, LogOut, Palette, Pencil, Plus, UserPlus } from 'lucide-angular';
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

@Component({
  selector: 'app-workspace-sidebar',
  standalone: true,
  imports: [
    HlmButtonImports,
    LucideAngularModule,
    FolderTreeComponent,
    RouterLink,
  ],
  template: `
    <div class="flex h-full flex-col">
      <div class="flex-1 space-y-1 overflow-y-auto p-3">
        <div class="flex min-h-10 items-center justify-between pb-1 pl-3">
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
                class="list-row"
                [class.is-active]="expandedId() === workspace.id"
              >
                <lucide-icon [img]="Layers" class="h-4 w-4 shrink-0" />
                <span class="truncate">{{ workspace.name }}</span>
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
              <div class="mt-1 pl-3">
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
        class="shrink-0 space-y-1 border-t border-border p-3 md:hidden"
      >
        <a routerLink="/settings/appearance" class="list-row">
          <lucide-icon [img]="Palette" class="h-4 w-4" />
          Appearance
        </a>

        @if (auth.isAdmin()) {
          <a
            routerLink="/settings/ai"
            class="list-row md:text-sm"
          >
            <lucide-icon [img]="Bot" class="w-4 h-4" />
            AI settings
          </a>
          <a routerLink="/settings/invites" class="list-row md:text-sm">
            <lucide-icon [img]="UserPlus" class="w-4 h-4" />
            Invite people
          </a>
        }

        <div class="flex items-center gap-1">
          <a
            routerLink="/account"
            class="list-row md:text-sm"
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
  protected readonly Palette = Palette;
  protected readonly Plus = Plus;
  protected readonly Layers = Layers;
  protected readonly Pencil = Pencil;
  protected readonly Bot = Bot;
  protected readonly CircleUser = CircleUser;
  protected readonly LogOut = LogOut;
  protected readonly UserPlus = UserPlus;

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

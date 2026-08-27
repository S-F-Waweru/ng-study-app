import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Layers } from 'lucide-angular';
import { WorkspaceStore } from '../../features/workspace/data-access/workspace.store';
import { FolderTreeComponent } from '../../features/folder/ui/folder-tree.component';
import { ActiveScopeStore } from '../../core/store/active-scope.store';
import { DialogHelperService } from '../../shared/services/dialog-helper.service';


@Component({
  selector: 'app-workspace-sidebar',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, FolderTreeComponent],
  template: `
    <div class="h-full overflow-y-auto p-2 space-y-1">
      <div class="flex items-center justify-between px-1 py-1">
        <span class="text-xs font-medium text-muted-foreground uppercase">Workspaces</span>
        <button hlmBtn variant="ghost" size="icon" (click)="createWorkspace()">
          <lucide-icon [img]="Plus" class="w-4 h-4" />
        </button>
      </div>

      @for (workspace of store.workspaces(); track workspace.id) {
        <div>
          <button
            (click)="select(workspace.id, workspace.name)"
            class="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-left"
            [class.bg-muted]="expandedId() === workspace.id"
          >
            <lucide-icon [img]="Layers" class="w-4 h-4 text-primary shrink-0" />
            <span class="truncate text-foreground">{{ workspace.name }}</span>
          </button>

          @if (expandedId() === workspace.id) {
            <div class="ml-2 mt-1">
              <app-folder-tree [workspaceId]="workspace.id" />
            </div>
          }
        </div>
      } @empty {
        <p class="text-xs text-muted-foreground px-1">No workspaces yet.</p>
      }
    </div>
  `,
})
export class WorkspaceSidebarComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly expandedId = signal<string | null>(null);
  protected readonly Plus = Plus;
  protected readonly Layers = Layers;

  private readonly dialogs = inject(DialogHelperService);

  ngOnInit() {
    this.store.load();
  }

  select(id: string, name: string) {
    this.expandedId.set(id);
    this.activeScope.setScope({ scopeId: id, scopeType: 'Workspace' }, name);
  }

  async createWorkspace() {
    const name = await this.dialogs.promptText({ title: 'New Workspace', label: 'Name' });
      if (name) this.store.create({ name });
  }
}

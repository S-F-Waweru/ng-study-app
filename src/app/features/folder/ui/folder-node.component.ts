import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideAngularModule, ChevronRight, ChevronDown, Folder as FolderIcon, Plus, Trash2 } from 'lucide-angular';
import { firstValueFrom } from 'rxjs';
import { toast } from '@spartan-ng/brain/sonner';
import { FolderStore } from '../data-access/folder.store';
import { FolderService } from '../data-access/folder.service';
import { Folder } from '../data-access/folder.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';

@Component({
  selector: 'app-folder-node',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div>
      <div class="group flex min-h-11 items-center gap-1 rounded-lg px-1 hover:bg-muted md:min-h-10"
        [class.bg-accent]="isActive()">
        <button (click)="toggle()" [attr.aria-expanded]="expanded()" [attr.aria-label]="'Show folders in ' + folder().name" class="p-2 md:p-1 pointer-coarse:p-2.5">
          <lucide-icon [img]="expanded() ? ChevronDown : ChevronRight" class="w-4 h-4 text-muted-foreground" />
        </button>
        <lucide-icon [img]="FolderIcon" class="h-4 w-4" />
        <button (click)="select()" class="min-w-0 flex-1 self-stretch truncate text-left text-base text-foreground">
          {{ folder().name }}
        </button>
        <button (click)="addChild()" [attr.aria-label]="'New folder in ' + folder().name" class="p-2 md:p-1 pointer-coarse:p-2.5 md:pointer-fine:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <lucide-icon [img]="Plus" class="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button (click)="remove()" [attr.aria-label]="'Delete ' + folder().name" class="p-2 md:p-1 pointer-coarse:p-2.5 md:pointer-fine:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <lucide-icon [img]="Trash2" class="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      @if (expanded()) {
        <div class="ml-4 border-l border-border pl-1">
          @for (child of children(); track child.id) {
            <app-folder-node [folder]="child" />
          } @empty {
            <p class="text-xs text-muted-foreground py-1">Empty</p>
          }
        </div>
      }
    </div>
  `,
})
export class FolderNodeComponent {
  readonly folder = input.required<Folder>();

  protected readonly store = inject(FolderStore);
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly folderService = inject(FolderService);

  protected readonly expanded = signal(false);
  protected readonly children = computed(() =>
    this.store.childrenFor(this.folder().workspaceId, this.folder().id)
  );

  protected readonly isActive = computed(() => this.activeScope.scope()?.scopeId === this.folder().id);

  protected readonly ChevronRight = ChevronRight;
  protected readonly ChevronDown = ChevronDown;
  protected readonly FolderIcon = FolderIcon;
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;
  private readonly dialogs  = inject(DialogHelperService)

  toggle() {
    const next = !this.expanded();
    this.expanded.set(next);
    if (next) {
      this.store.loadChildren({ workspaceId: this.folder().workspaceId, parentFolderId: this.folder().id });
    }
  }

  select() {
    this.activeScope.setScope(
      { scopeId: this.folder().id, scopeType: 'Folder' },
      this.folder().name
    );
  }

  async addChild() {
   const name = await this.dialogs.promptText({ title: 'New folder', label: 'Name' })
    if (name) {
      this.store.create({ workspaceId: this.folder().workspaceId, parentFolderId: this.folder().id, name });
      this.expanded.set(true);
    }
  }

  async remove() {
    const folder = this.folder();
    // ParentFolderId is a Restrict FK — the API throws a 500 while sub-folders exist,
    // so check the descendants (the folder itself is always included) before asking.
    const descendants = await firstValueFrom(this.folderService.getDescendants(folder.id)).catch(() => null);
    if (descendants && descendants.length > 1) {
      toast.error('Delete sub-folders first', {
        description: `"${folder.name}" still contains nested folders; the server rejects deleting a folder that has children.`,
      });
      return;
    }

    const confirmed = await this.dialogs.confirm({
      title: 'Delete folder',
      message: `Delete "${folder.name}"? Notes, documents and scribbles filed here are not deleted — they become unreachable from the folder tree.`,
    });
    if (confirmed) {
      this.store.remove(folder);
    }
  }
}

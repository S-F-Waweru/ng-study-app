import { LucideAngularModule, Plus } from 'lucide-angular';
import { Component, OnInit, inject, input, computed } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FolderStore } from '../data-access/folder.store';
import { FolderNodeComponent } from './folder-node.component';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';

@Component({
  selector: 'app-folder-tree',
  standalone: true,
  imports: [FolderNodeComponent, LucideAngularModule, ...HlmButtonImports],
  template: `
    <div class="space-y-1">
      <div class="flex items-center justify-between px-1">
        <span class="section-label">Folders</span>
        <button hlmBtn variant="ghost" size="icon" aria-label="New folder" title="New folder" (click)="addRootFolder()">
          <lucide-icon [img]="Plus" class="h-4 w-4" />
        </button>
      </div>
      @for (folder of rootFolders(); track folder.id) {
        <app-folder-node [folder]="folder" />
      }
    </div>
  `,
})
export class FolderTreeComponent implements OnInit {
  protected readonly Plus = Plus;
  readonly workspaceId = input.required<string>();
  private readonly dialogs = inject(DialogHelperService);

  protected readonly store = inject(FolderStore);
  protected readonly rootFolders = computed(() => this.store.childrenFor(this.workspaceId(), null));

  ngOnInit() {
    this.store.loadChildren({ workspaceId: this.workspaceId(), parentFolderId: null });
  }

  async addRootFolder() {
    const name = await this.dialogs.promptText({ title: 'New folder', label: 'Name' });
    if (name) this.store.create({ workspaceId: this.workspaceId(), parentFolderId: null, name });
  }
}

import { Component, OnInit, inject, input, computed } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FolderStore } from '../data-access/folder.store';
import { FolderNodeComponent } from './folder-node.component';

@Component({
  selector: 'app-folder-tree',
  standalone: true,
  imports: [FolderNodeComponent, ...HlmButtonImports],
  template: `
    <div class="space-y-1">
      <div class="flex items-center justify-between px-1">
        <span class="text-xs font-medium text-muted-foreground uppercase">Folders</span>
        <button hlmBtn variant="ghost" size="sm" (click)="addRootFolder()">+ New</button>
      </div>
      @for (folder of rootFolders(); track folder.id) {
        <app-folder-node [folder]="folder" />
      }
    </div>
  `,
})
export class FolderTreeComponent implements OnInit {
  readonly workspaceId = input.required<string>();

  protected readonly store = inject(FolderStore);
  protected readonly rootFolders = computed(() => this.store.childrenFor(this.workspaceId(), null));

  ngOnInit() {
    this.store.loadChildren({ workspaceId: this.workspaceId(), parentFolderId: null });
  }

  addRootFolder() {
    const name = prompt('New folder name');
    if (name) this.store.create({ workspaceId: this.workspaceId(), parentFolderId: null, name });
  }
}

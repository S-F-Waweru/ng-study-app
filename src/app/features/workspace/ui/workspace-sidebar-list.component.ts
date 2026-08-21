import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Folder, LucideAngularModule } from 'lucide-angular';
import { WorkspaceStore } from '../data-access/workspace.store';

@Component({
  selector: 'app-workspace-sidebar-list',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  template: `
    <nav class="flex flex-col gap-1 px-2">
      @for (workspace of store.workspaces(); track workspace.id) {
        <a
          [routerLink]="['/workspaces', workspace.id]"
          routerLinkActive="bg-accent text-accent-foreground"
          class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent/50 truncate"
        >
          <lucide-icon [img]="Folder" class="w-4 h-4 shrink-0" />
          <span class="truncate">{{ workspace.name }}</span>
        </a>
      }
    </nav>
  `,
})
export class WorkspaceSidebarListComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  protected readonly Folder = Folder;
  ngOnInit() { this.store.load(); }


}

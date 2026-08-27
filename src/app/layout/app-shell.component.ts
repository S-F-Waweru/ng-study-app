// src/app/layout/app-shell.component.ts
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideAngularModule, LayoutGrid, Folder, FileText, MessageSquare, Settings, Plus } from 'lucide-angular';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { WorkspaceStore } from '../features/workspace/data-access/workspace.store';
import { WorkspaceSidebarListComponent } from '../features/workspace/ui/workspace-sidebar-list.component';
import {
  WorkspaceFormData,
  WorkspaceFormDialogComponent
} from '../features/workspace/ui/workspace-form-dialog.component';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { DialogHelperService } from '../shared/services/dialog-helper.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LucideAngularModule,
    ...HlmButtonImports,
    WorkspaceSidebarListComponent,
  ],
  template: `
    <div class="flex h-screen bg-background">
      <!-- Sidebar -->
      <aside class="w-48 shrink-0 border-r border-border flex flex-col">
        <div class="p-4 border-b border-border">
          <span class="font-semibold text-foreground">StudyApp</span>
        </div>

        <!-- Static nav -->
        <nav class="p-2 space-y-1">
          <a
            routerLink="/workspaces"
            routerLinkActive="bg-accent text-accent-foreground"
            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent/50"
          >
            <lucide-icon [img]="LayoutGrid" class="w-4 h-4" /> Workspaces
          </a>
        </nav>

        <!-- Workspace list (dynamic section) -->
        <div class="flex-1 overflow-y-auto px-2">
          <div class="flex items-center justify-between px-2 py-1.5">
            <span class="text-xs font-medium text-muted-foreground uppercase">Your Workspaces</span>
            <button hlmBtn variant="ghost" size="icon" class="h-6 w-6" (click)="createWorkspace()">
              <lucide-icon [img]="Plus" class="w-3.5 h-3.5" />
            </button>
          </div>

          <app-workspace-sidebar-list></app-workspace-sidebar-list>

          <!--          @for (ws of store.workspaces(); track ws.id) {-->
          <!--            <a [routerLink]="['/workspaces', ws.id]" routerLinkActive="bg-accent text-accent-foreground"-->
          <!--               class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent/50 truncate">-->
          <!--              <lucide-icon [img]="Folder" class="w-4 h-4 shrink-0" />-->
          <!--              <span class="truncate">{{ ws.name }}</span>-->
          <!--            </a>-->
          <!--          }-->
        </div>

        <!-- Bottom nav -->
        <div class="p-2 border-t border-border">
          <a
            routerLink="/settings"
            routerLinkActive="bg-accent text-accent-foreground"
            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent/50"
          >
            <lucide-icon [img]="Settings" class="w-4 h-4" /> Settings
          </a>
        </div>
      </aside>

      <!-- Main content -->
      <main class="flex-1 overflow-y-auto">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AppShellComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  protected readonly LayoutGrid = LayoutGrid;
  protected readonly Folder = Folder;
  protected readonly Settings = Settings;
  protected readonly Plus = Plus;
  private readonly dialogService = inject(HlmDialogService);

  ngOnInit() {
    this.store.load();
  }

  private readonly dialogs = inject(DialogHelperService)

  // createWorkspace() {
  //   const dialogRef = this.dialogService.open(WorkspaceFormDialogComponent, {
  //   context: { mode: 'create' } as WorkspaceFormData,
  //   contentClass: 'sm:max-w-xl w-full',
  // });

  //   dialogRef.closed$.subscribe((result: any) => {
  //     if (!result) return;

  //     console.log(result);
  //     this.store.create({ name: result.name });
  //     toast.success('Workspace created', { description: result.name });
  //   });
  // }
  //
  async createWorkspace() {
      const name = await this.dialogs.promptText({ title: 'New Workspace', label: 'Name' });
      if (name) this.store.create({ name });
  }
}

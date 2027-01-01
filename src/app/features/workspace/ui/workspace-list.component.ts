import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2, Pencil } from 'lucide-angular';
import { WorkspaceStore } from '../data-access/workspace.store';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { WorkspaceFormData, WorkspaceFormDialogComponent } from './workspace-form-dialog.component';
import { toast } from '@spartan-ng/brain/sonner';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';

@Component({
  selector: 'app-workspace-list',
  standalone: true,
  imports: [RouterLink, ...HlmButtonImports, LucideAngularModule],
  template: `
    <div class="p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h1 class="font-display text-lg font-semibold text-foreground">Workspaces</h1>
        <button hlmBtn (click)="createDraft()">
          <lucide-icon [img]="Plus" class="w-4 h-4 mr-1" />
          New Workspace
        </button>
      </div>

      @if (store.loading()) {
        <p class="text-muted-foreground text-sm">Loading…</p>
      }

      @if (store.error()) {
        <p class="text-sm text-red-600">{{ store.error() }}</p>
      }

      <ul class="space-y-2">
        @for (workspace of store.workspaces(); track workspace.id) {
          <li class="flex items-center justify-between rounded-md border border-border bg-card p-3">
            <a [routerLink]="[workspace.id]" class="text-card-foreground hover:underline">
              {{ workspace.name }}
            </a>
            <div class="flex gap-2">
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                (click)="rename(workspace.id, workspace.name)"
              >
                <lucide-icon [img]="Pencil" class="w-4 h-4" />
              </button>
              <button hlmBtn variant="ghost" size="icon" (click)="remove(workspace.id, workspace.name)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
          </li>
        }
      </ul>
    </div>
  `,
})
export class WorkspaceListComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;
  protected readonly Pencil = Pencil;

  private readonly dialogService = inject(HlmDialogService);

  private  readonly  dialogs = inject(DialogHelperService);

  ngOnInit() {
    this.store.load();
  }

  async createDraft() {
    const name = await this.dialogs.promptText({ title: 'New Workspace', label: 'Name' });
    if (name) this.store.create({ name });
  }


  async rename(id: string, currentName: string) {
    const name = await this.dialogs.promptText({ title: 'Rename Workspace', label: 'Name', initialValue: currentName, confirmLabel: 'Rename' });
    if (name && name !== currentName) this.store.rename({ id, name });
  }

  async remove(id: string, name: string) {
    // The backend has no FK cascade from folders/notes/documents to workspaces:
    // deleting the row orphans its contents, so warn explicitly before doing it.
    const confirmed = await this.dialogs.confirm({
      title: 'Delete Workspace',
      message: `Delete "${name}"? Its folders, notes, documents and scribbles are NOT deleted — the server leaves them orphaned and unreachable. This cannot be undone.`,
    });
    if (confirmed) this.store.remove(id);
  }


}

import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FolderTreeComponent } from '../../folder/ui/folder-tree.component';
import { NotePanelComponent } from '../../note/ui/note-panel.component';
import { DocumentPanelComponent } from '../../document/ui/document-panel.component';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { ScribblePanelComponent } from '../../scribble/ui/scribble-panel.component';
import { ChatPanelComponent } from '../../chat/ui/chat-panel.component';

type Tab = 'notes' | 'documents' | 'scribbles' | 'chats';

@Component({
  selector: 'app-workspace-detail',
  standalone: true,
  imports: [
    FolderTreeComponent,
    NotePanelComponent,
    DocumentPanelComponent,
    HlmButtonImports,
    ScribblePanelComponent,
    ChatPanelComponent,
  ],
  template: `
    <div class="flex h-[calc(100vh-4rem)]">
      <div class="w-36 border-r border-border overflow-y-auto p-2">
        <app-folder-tree [workspaceId]="workspaceId" />
      </div>
      <div class="flex-1 flex flex-col">
        <div class="flex gap-2 border-b border-border p-2">
          <button
            hlmBtn
            [variant]="tab() === 'notes' ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set('notes')"
          >
            Notes
          </button>
          <button
            hlmBtn
            [variant]="tab() === 'documents' ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set('documents')"
          >
            Documents
          </button>
          <button
            hlmBtn
            [variant]="tab() === 'scribbles' ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set('scribbles')"
          >
            Scribbles
          </button>
          <button
            hlmBtn
            [variant]="tab() === 'chats' ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set('chats')"
          >
            Chats
          </button>
        </div>
        <div class="flex-1 overflow-y-auto">
          @if (tab() === 'notes') {
            <app-note-panel />
          } @else if (tab() === 'documents') {
            <app-document-panel />
          } @else if (tab() === 'scribbles') {
            <app-scribble-panel />
          } @else {
            <app-chat-panel />
          }
        </div>
      </div>
    </div>
  `,
})
export class WorkspaceDetailComponent {
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly workspaceId = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  protected readonly tab = signal<Tab>('notes');

  constructor() {
    this.activeScope.setScope({ scopeId: this.workspaceId, scopeType: 'Workspace' }, 'Workspace');
  }
}

import { Component, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NotePanelComponent } from '../../features/note/ui/note-panel.component';
import { DocumentPanelComponent } from '../../features/document/ui/document-panel.component';
import { ScribblePanelComponent } from '../../features/scribble/ui/scribble-panel.component';
import { ChatPanelComponent } from '../../features/chat/ui/chat-panel.component';

type Tab = 'notes' | 'documents' | 'scribbles' | 'chat';

@Component({
  selector: 'app-submodule-tabs',
  standalone: true,
  imports: [HlmButtonImports, NotePanelComponent, DocumentPanelComponent, ScribblePanelComponent, ChatPanelComponent],
  template: `
    <div class="flex flex-col h-full">
      <div class="flex gap-1 border-b border-border px-2 py-1.5">
        @for (t of tabs; track t.key) {
          <button
            hlmBtn
            [variant]="tab() === t.key ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set(t.key)"
          >
            {{ t.label }}
          </button>
        }
      </div>
      <div class="flex-1 overflow-hidden">
        @switch (tab()) {
          @case ('notes') { <app-note-panel /> }
          @case ('documents') { <app-document-panel /> }
          @case ('scribbles') { <app-scribble-panel /> }
          @case ('chat') { <app-chat-panel /> }
        }
      </div>
    </div>
  `,
})
export class SubmoduleTabsComponent {
  protected readonly tab = signal<Tab>('notes');
  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'notes', label: 'Notes' },
    { key: 'documents', label: 'Documents' },
    { key: 'scribbles', label: 'Scribbles' },
    { key: 'chat', label: 'Chat' },
  ];
}

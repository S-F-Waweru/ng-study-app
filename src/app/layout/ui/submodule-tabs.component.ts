import { Component, signal } from '@angular/core';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import { NotePanelComponent } from '../../features/note/ui/note-panel.component';
import { DocumentPanelComponent } from '../../features/document/ui/document-panel.component';
import { ScribblePanelComponent } from '../../features/scribble/ui/scribble-panel.component';
import { ChatPanelComponent } from '../../features/chat/ui/chat-panel.component';

type Tab = 'notes' | 'documents' | 'scribbles' | 'chat';

@Component({
  selector: 'app-submodule-tabs',
  standalone: true,
  imports: [
    NotePanelComponent,
    DocumentPanelComponent,
    ScribblePanelComponent,
    ChatPanelComponent,
    SketchBorderDirective,
  ],
  template: `
    <div class="flex flex-col h-full">
      <!-- chapter tabs: book-style rules instead of pill buttons -->
      <div
        role="tablist"
        class="flex gap-5 overflow-x-auto border-b border-border bg-sidebar px-4 rule-notebook"
        appSketchBorder="underline"
        [sketchStrokeWidth]="1.6"
        [sketchRoughness]="0.8"
      >
        @for (t of tabs; track t.key) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="tab() === t.key"
            class="-mb-px px-1 py-2.5 text-[0.95rem] transition-colors font-display hover:text-primary"
            [appSketchBorder]="tab() === t.key ? 'underline' : 'none'"
            [sketchStrokeWidth]="2.2"
            [class.font-semibold]="tab() === t.key"
            [class.text-primary]="tab() === t.key"
            [class.text-muted-foreground]="tab() !== t.key"
            (click)="tab.set(t.key)"
          >
            {{ t.label }}
          </button>
        }
      </div>
      <div class="min-h-0 flex-1 overflow-hidden" role="tabpanel">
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

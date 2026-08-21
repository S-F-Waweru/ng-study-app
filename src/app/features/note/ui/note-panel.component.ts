import { Component, effect, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { NoteStore } from '../data-access/note.store';
import { Note } from '../data-access/note.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';

@Component({
  selector: 'app-note-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <div class="flex h-full">
      <!-- list -->
      <div class="w-64 border-r border-border p-3 space-y-2 overflow-y-auto">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-muted-foreground uppercase">Notes</span>
          <button hlmBtn variant="ghost" size="icon" (click)="createDraft()">
            <lucide-icon [img]="Plus" class="w-4 h-4" />
          </button>
        </div>

        @if (noteStore.loading()) {
          <p class="text-xs text-muted-foreground">Loading…</p>
        }

        @for (note of noteStore.notes(); track note.id) {
          <button
            (click)="select(note)"
            class="w-full text-left rounded-md px-2 py-1.5 text-sm truncate"
            [class.bg-muted]="selected()?.id === note.id"
          >
            {{ note.title }}
          </button>
        }
      </div>

      <!-- editor -->
      <div class="flex-1 p-4">
        @if (selected(); as note) {
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <input
                [value]="note.title"
                (blur)="saveTitle($event, note)"
                class="text-lg font-semibold bg-transparent outline-none flex-1 text-foreground"
              />
              <button hlmBtn variant="ghost" size="icon" (click)="remove(note)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
            <textarea
              [value]="note.content"
              (blur)="saveContent($event, note)"
              rows="16"
              class="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground"
            ></textarea>
          </div>
        } @else {
          <p class="text-muted-foreground text-sm">Select or create a note.</p>
        }
      </div>
    </div>
  `,
})
export class NotePanelComponent {
  protected readonly noteStore = inject(NoteStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Note | null>(null);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  constructor() {
    // this is the scoping concept in action: whenever the active Workspace/Folder changes,
    // the Note list reloads automatically — no manual wiring between Folder and Note components.
    effect(() => {
      const scope = this.activeScope.scope();
      this.selected.set(null);
      if (scope) this.noteStore.loadByScope(scope);
    });
  }

  createDraft() {
    const scope = this.activeScope.scope();
    if (!scope) return;
    const title = prompt('Note title') ?? 'Untitled';
    this.noteStore.create({ ...scope, title, content: '' });
  }

  select(note: Note) {
    this.selected.set(note);
  }

  saveTitle(event: Event, note: Note) {
    const title = (event.target as HTMLInputElement).value;
    if (title !== note.title) {
      this.noteStore.update({ id: note.id, request: { title, content: note.content } });
    }
  }

  saveContent(event: Event, note: Note) {
    const content = (event.target as HTMLTextAreaElement).value;
    if (content !== note.content) {
      this.noteStore.update({ id: note.id, request: { title: note.title, content } });
    }
  }

  remove(note: Note) {
    if (confirm(`Delete "${note.title}"?`)) {
      this.noteStore.remove(note.id);
      this.selected.set(null);
    }
  }
}

import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NotebookPen, LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { NoteStore } from '../data-access/note.store';
import { Note } from '../data-access/note.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { NoteEditorComponent } from './note-editor.component';
import { Autosave } from '../../../shared/autosave';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';
import { DetailHeaderComponent, SplitPanelComponent } from '../../../shared/ui/split-panel.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';

@Component({
  selector: 'app-note-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, NoteEditorComponent, SplitPanelComponent, DetailHeaderComponent, EmptyStateComponent],
  template: `
    <app-split-panel label="Notes" [detailOpen]="!!selected()">
      <button panelActions hlmBtn variant="ghost" size="icon" aria-label="New note" title="New note" (click)="createDraft()">
        <lucide-icon [img]="Plus" class="h-5 w-5" />
      </button>

      <div panelList class="space-y-1">
        @for (note of noteStore.notes(); track note.id) {
          <button type="button" class="list-row" [class.is-active]="selected()?.id === note.id" (click)="select(note)">
            <span class="truncate" [title]="note.title">{{ note.title }}</span>
          </button>
        } @empty {
          @if (noteStore.loading()) {
            <p class="px-1 text-muted-foreground">Loading…</p>
          } @else {
            <p class="px-1 pb-2 text-muted-foreground">No notes here yet.</p>
            <button hlmBtn (click)="createDraft()">Write a note</button>
          }
        }
      </div>

      @if (selected(); as note) {
        <app-detail-header backLabel="Back to notes" (back)="close()">
          <input
            aria-label="Note title"
            [value]="note.title"
            (blur)="saveTitle($event, note)"
            class="detail-title"
          />
          <button headerActions hlmBtn variant="ghost" size="icon" aria-label="Delete note" title="Delete note" (click)="remove(note)">
            <lucide-icon [img]="Trash2" class="h-4 w-4" />
          </button>
        </app-detail-header>
        @if (noteStore.error(); as error) {
          <p role="alert" class="px-4 pb-2 text-sm text-destructive">{{ error }}</p>
        }
        <!-- the editor reads its content once, so every note needs its own instance -->
        @for (id of [note.id]; track id) {
          <app-note-editor [content]="note.content" (contentChange)="onContentChange($event, note)" />
        }
      } @else {
        <app-empty-state [icon]="NotebookPen" heading="Pick a note" text="Choose a note from the list to read or edit it, or start a new one." />
      }
    </app-split-panel>
  `,
})
export class NotePanelComponent {
  protected readonly noteStore = inject(NoteStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Note | null>(null);
  protected readonly NotebookPen = NotebookPen;
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  private readonly autosave = new Autosave<Pick<Note, 'id' | 'title' | 'content'>>(({ id, title, content }) =>
    this.noteStore.update({ id, request: { title, content } }),
  );

  constructor() {
    // this is the scoping concept in action: whenever the active Workspace/Folder changes,
    // the Note list reloads automatically — no manual wiring between Folder and Note components.
    effect(() => {
      const scope = this.activeScope.scope();
      untracked(() => {
        this.autosave.flush();
        this.selected.set(null);
        if (scope) this.noteStore.loadByScope(scope);
      });
    });

    inject(DestroyRef).onDestroy(() => this.autosave.flush());
  }

  onContentChange(content: string, note: Note) {
    this.edit({ ...note, content });
  }

  /** Keeps the open note current, so a later title save never carries old content (or the reverse). */
  private edit(note: Note) {
    this.selected.set(note);
    this.autosave.queue({ id: note.id, title: note.title, content: note.content });
  }

  private readonly dialogs = inject(DialogHelperService)

  async createDraft() {

    const scope = this.activeScope.scope();
    if (!scope) return;
     const title = await this.dialogs.promptText({ title: 'New note', label: 'Title' })
    // const title = prompt('Note title') ?? 'Untitled';
    if (title) {
      this.noteStore.create({ ...scope, title, content: '' });
    }
  }

  select(note: Note) {
    if (note.id === this.selected()?.id) return;
    this.autosave.flush();
    this.selected.set(note);
  }

  protected close() {
    this.autosave.flush();
    this.selected.set(null);
  }

  saveTitle(event: Event, note: Note) {
    const input = event.target as HTMLInputElement;
    const title = input.value.trim();
    if (!title) {
      input.value = note.title; // a note without a title can't be found in the list
      return;
    }
    if (title === note.title) return;
    this.edit({ ...note, title });
    this.autosave.flush();
  }

  async remove(note: Note) {
    const confirmed = await this.dialogs.confirm({ title: 'Delete note', message: `Delete "${note.title}"? This cannot be undone.` });
    if (confirmed) {
      this.autosave.discard();
      this.noteStore.remove(note.id);
      this.selected.set(null);
    }
  }
}

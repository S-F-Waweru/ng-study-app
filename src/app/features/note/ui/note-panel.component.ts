import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { ArrowLeft, LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { NoteStore } from '../data-access/note.store';
import { Note } from '../data-access/note.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { NoteEditorComponent } from './note-editor.component';
import { Autosave } from '../../../shared/autosave';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

@Component({
  selector: 'app-note-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, NoteEditorComponent, SketchBorderDirective],
  template: `
    <div class="flex h-full">
      <!-- list: a table of contents on the desk -->
      <div
        [class.max-md:hidden]="selected()"
        class="w-full shrink-0 md:w-52 border-r border-border/70 bg-sidebar/50 rule-ink"
        appSketchBorder="right"
        [sketchStrokeWidth]="1.5"
        [sketchRoughness]="1"
      >
        <div class="h-full space-y-1.5 overflow-y-auto p-3">
          <div class="flex items-center justify-between">
            <span class="section-label">Notes</span>
            <button hlmBtn variant="ghost" size="icon" aria-label="New note" title="New note" (click)="createDraft()">
              <lucide-icon [img]="Plus" class="w-4 h-4" />
            </button>
          </div>

          @if (noteStore.loading()) {
            <p class="text-xs text-muted-foreground">Loading…</p>
          }

          @for (note of noteStore.notes(); track note.id) {
            <button
              (click)="select(note)"
              class="w-full text-left rounded-sm border-l-2 border-transparent px-2 py-2 text-[0.95rem] leading-snug truncate text-foreground hover:bg-accent/35"
              [class.border-primary]="selected()?.id === note.id"
              [class.bg-accent]="selected()?.id === note.id"
            >
              {{ note.title }}
            </button>
          } @empty {
            @if (!noteStore.loading()) {
              <p class="text-sm text-muted-foreground">No notes here yet.</p>
              <button hlmBtn size="sm" (click)="createDraft()">Write a note</button>
            }
          }
        </div>
      </div>

      <!-- editor -->
      <div class="flex min-h-0 min-w-0 flex-1 flex-col p-2 sm:p-4" [class.max-md:hidden]="!selected()">
        @if (selected(); as note) {
          <div class="flex min-h-0 flex-1 flex-col gap-3">
            <div
              class="flex items-center justify-between gap-2 border-b border-border pb-2 rule-ink"
              appSketchBorder="underline"
              [sketchStrokeWidth]="1.3"
              [sketchRoughness]="0.9"
            >
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                class="shrink-0 md:hidden"
                aria-label="Back to notes"
                (click)="close()"
              >
                <lucide-icon [img]="ArrowLeft" class="h-4 w-4" />
              </button>
              <input
                aria-label="Note title"
                [value]="note.title"
                (blur)="saveTitle($event, note)"
                class="font-display min-w-0 flex-1 bg-transparent text-2xl font-semibold text-foreground outline-none"
              />
              <button hlmBtn variant="ghost" size="icon" aria-label="Delete note" title="Delete note" (click)="remove(note)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
            @if (noteStore.error(); as error) {
              <p role="alert" class="text-sm text-destructive">{{ error }}</p>
            }
            <!-- the editor reads its content once, so every note needs its own instance -->
            @for (id of [note.id]; track id) {
              <app-note-editor
                [content]="note.content"
                (contentChange)="onContentChange($event, note)"
              />
            }
          </div>
        } @else {
          <p class="text-sm italic text-muted-foreground">Select a note to read or edit it.</p>
        }
      </div>
    </div>
  `,
})
export class NotePanelComponent {
  protected readonly noteStore = inject(NoteStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Note | null>(null);
  protected readonly ArrowLeft = ArrowLeft;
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

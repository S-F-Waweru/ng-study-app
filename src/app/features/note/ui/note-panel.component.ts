import { Component, effect, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { NoteStore } from '../data-access/note.store';
import { Note } from '../data-access/note.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { NoteEditorComponent } from './note-editor.component';
import { debounceTime, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
        class="w-52 shrink-0 border-r border-border/70 bg-sidebar/50 rule-ink"
        appSketchBorder="right"
        [sketchStrokeWidth]="1.5"
        [sketchRoughness]="1"
      >
        <div class="h-full space-y-1.5 overflow-y-auto p-3">
          <div class="flex items-center justify-between">
            <span class="section-label">Notes</span>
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
              class="w-full text-left rounded-sm border-l-2 border-transparent px-2 py-2 text-[0.95rem] leading-snug truncate text-foreground hover:bg-accent/35"
              [class.border-primary]="selected()?.id === note.id"
              [class.bg-accent]="selected()?.id === note.id"
            >
              {{ note.title }}
            </button>
          }
        </div>
      </div>

      <!-- editor -->
      <div class="flex min-h-0 min-w-0 flex-1 flex-col p-4">
        @if (selected(); as note) {
          <div class="flex min-h-0 flex-1 flex-col gap-3">
            <div
              class="flex items-center justify-between gap-2 border-b border-border pb-2 rule-ink"
              appSketchBorder="underline"
              [sketchStrokeWidth]="1.3"
              [sketchRoughness]="0.9"
            >
              <input
                [value]="note.title"
                (blur)="saveTitle($event, note)"
                class="font-display text-2xl font-semibold bg-transparent outline-none flex-1 text-foreground"
              />
              <button hlmBtn variant="ghost" size="icon" (click)="remove(note)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
            <!--            <textarea-->
            <!--              [value]="note.content"-->
            <!--              (blur)="saveContent($event, note)"-->
            <!--              rows="16"-->
            <!--              class="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground"-->
            <!--            ></textarea>-->
            <app-note-editor
              [content]="note.content"
              (contentChange)="onContentChange($event, note)"
            />
          </div>
        } @else {
          <p class="text-sm italic text-muted-foreground">Select or create a note.</p>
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

  private readonly contentChanges$ = new Subject<{ id: string; title: string; content: string }>();

  constructor() {
    // this is the scoping concept in action: whenever the active Workspace/Folder changes,
    // the Note list reloads automatically — no manual wiring between Folder and Note components.
    effect(() => {
      const scope = this.activeScope.scope();
      this.selected.set(null);
      if (scope) this.noteStore.loadByScope(scope);
    });

    this.contentChanges$
      .pipe(debounceTime(800), takeUntilDestroyed())
      .subscribe((payload) =>
        this.noteStore.update({
          id: payload.id,
          request: { title: payload.title, content: payload.content },
        }),
      );
  }

  onContentChange(content: string, note: Note) {
    this.contentChanges$.next({ id: note.id, title: note.title, content });
  }
  private readonly dialogs = inject(DialogHelperService)

  async createDraft() {

    const scope = this.activeScope.scope();
    if (!scope) return;
     const title = await this.dialogs.promptText({title : "create Note",label : "title" })
    // const title = prompt('Note title') ?? 'Untitled';
    if (title) {
      this.noteStore.create({ ...scope, title, content: '' });
    }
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

  async remove(note: Note) {
    const confirmed = await this.dialogs.confirm({ title: 'Delete Note', message: `Delete "${note.title}"?"  This cannot be undone.` });
    if (confirmed) {
      this.noteStore.remove(note.id);
      this.selected.set(null);
    }
  }
}

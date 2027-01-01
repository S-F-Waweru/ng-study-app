import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Autosave } from '../../../shared/autosave';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import { LucideAngularModule, Link2, Plus, Trash2, X } from 'lucide-angular';
import { toast } from '@spartan-ng/brain/sonner';
import { ScribbleStore } from '../data-access/scribble.store';
import { ScribbleService } from '../data-access/scribble.service';

import { Scribble } from '../data-access/scribble.model';
import { Note } from '../../note/data-access/note.model';
import { NoteService } from '../../note/data-access/note.service';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { ThemeService } from '../../../core/theme/theme.service';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';

/**
 * The Excalidraw widget is an ~8 MB UMD bundle served from /public. It used to sit in the
 * build's global `scripts`, which blew the initial-bundle budget, so it is injected here
 * on demand instead. The custom element upgrades as soon as the script defines it.
 */
let widgetScriptPromise: Promise<void> | null = null;

function loadExcalidrawWidget(): Promise<void> {
  widgetScriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'excalidraw-widget.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load the Excalidraw widget bundle'));
    document.head.appendChild(script);
  });
  return widgetScriptPromise;
}

@Component({
  selector: 'app-scribble-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, SketchBorderDirective],
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // required — <excalidraw-widget> is not a known Angular element
  template: `
    <div class="flex h-full max-md:flex-col">
      <div
        class="shrink-0 max-md:max-h-48 max-md:overflow-y-auto md:w-64 md:border-r border-border rule-ink"
        appSketchBorder="right"
        [sketchStrokeWidth]="1.5"
        [sketchRoughness]="1"
      >
        <div class="h-full space-y-2 overflow-y-auto p-3">
          <div class="flex items-center justify-between">
            <span class="section-label">Scribbles</span>
            <button hlmBtn variant="ghost" size="icon" aria-label="New scribble" title="New scribble" (click)="createDraft()">
              <lucide-icon [img]="Plus" class="w-4 h-4" />
            </button>
          </div>
          @for (scribble of store.scribbles(); track scribble.id) {
            <button
              (click)="select(scribble)"
              class="w-full text-left rounded-md px-2 py-1.5 text-sm truncate text-foreground"
              [class.bg-accent]="selected()?.id === scribble.id"
            >
              {{ scribble.title }}
            </button>
          } @empty {
            <p class="text-sm text-muted-foreground">No scribbles here yet.</p>
            <button hlmBtn size="sm" (click)="createDraft()">Start a sketch</button>
          }

          @if (selected(); as scribble) {
            <div class="mt-3 border-t border-border pt-3 space-y-2">
              <span class="section-label flex items-center gap-1">
                <lucide-icon [img]="Link2" class="w-3 h-3" />
                Linked notes
              </span>

              <div class="flex flex-wrap gap-1">
                @for (note of linkedNotes(scribble.id); track note.id) {
                  <span
                    class="inline-flex items-center gap-1 rounded-md border border-secondary-foreground/25 bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground"
                  >
                    <span class="truncate max-w-32">{{ note.title }}</span>
                    <button
                      type="button"
                      class="text-muted-foreground hover:text-foreground"
                      [attr.aria-label]="'Unlink ' + note.title"
                      (click)="unlinkNote(scribble, note)"
                    >
                      <lucide-icon [img]="X" class="w-3 h-3" />
                    </button>
                  </span>
                } @empty {
                  <span class="text-xs text-muted-foreground">None yet.</span>
                }
              </div>

              <select class="theme-select" appSketchBorder (change)="onLinkSelected(scribble, $event)">
                <option value="">Link a note…</option>
                @for (note of linkableNotes(scribble.id); track note.id) {
                  <option [value]="note.id">{{ note.title }}</option>
                }
              </select>

              <button hlmBtn variant="ghost" size="sm" (click)="remove(scribble)">
                <lucide-icon [img]="Trash2" class="mr-1 h-4 w-4" />
                Delete scribble
              </button>
            </div>
          }
        </div>
      </div>

      <div
        class="relative min-h-0 flex-1 bg-card rule-ink"
        appSketchBorder="rect"
        [sketchStrokeWidth]="1.4"
        [sketchRoughness]="1"
      >
        @if (selected(); as scribble) {
          @for (id of [scribble.id]; track id) {
            <excalidraw-widget
              [attr.scene]="scribble.canvasData"
              [attr.theme]="theme.isDark() ? 'dark' : 'light'"
              (scenechange)="onSceneChange($event, scribble)"
              style="display:block; height:100%; width:100%;"
            ></excalidraw-widget>
          }
        } @else {
          <p class="p-4 text-muted-foreground text-sm">Select a scribble to open it.</p>
        }
      </div>
    </div>
  `,
})
export class ScribblePanelComponent {
  protected readonly store = inject(ScribbleStore);
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly theme = inject(ThemeService);
  private readonly scribbleService = inject(ScribbleService);
  private readonly noteService = inject(NoteService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly selected = signal<Scribble | null>(null);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;
  protected readonly Link2 = Link2;
  protected readonly X = X;

  /** Notes of the selected scribble's scope, used for the link picker. */
  private readonly scopeNotes = signal<Note[]>([]);

  /**
   * (scribbleId → linked note ids). There is no API to list existing links,
   * so links are tracked client-side for this session (backend §3.6).
   */
  private readonly linkedByScribble = signal<Record<string, string[]>>({});

  // Excalidraw reports every stroke; only persist after a pause
  private readonly autosave = new Autosave<Pick<Scribble, 'id' | 'title' | 'canvasData'>>((draft) =>
    this.store.updateCanvas(draft),
  );

  private readonly dialogs = inject(DialogHelperService);

  constructor() {
    loadExcalidrawWidget().catch(() => toast.error('Failed to load the Excalidraw widget'));

    effect(() => {
      const scope = this.activeScope.scope();
      untracked(() => {
        this.autosave.flush();
        this.selected.set(null);
        this.scopeNotes.set([]);
        if (scope) this.store.loadByScope(scope);
      });
    });

    this.destroyRef.onDestroy(() => this.autosave.flush());
  }

  async createDraft() {
    const scope = this.activeScope.scope();
    if (!scope) return;
    const title = await this.dialogs.promptText({ title: 'create Note', label: 'title' });

    if (title) {
      this.store.create({ ...scope, title, canvasData: '{}' });
    }
  }

  select(scribble: Scribble) {
    if (scribble.id === this.selected()?.id) return;
    this.autosave.flush();
    this.selected.set(scribble);
    this.loadScopeNotes(scribble);
  }

  protected linkedNotes(scribbleId: string): Note[] {
    const ids = this.linkedByScribble()[scribbleId] ?? [];
    return this.scopeNotes().filter(note => ids.includes(note.id));
  }

  protected linkableNotes(scribbleId: string): Note[] {
    const ids = this.linkedByScribble()[scribbleId] ?? [];
    return this.scopeNotes().filter(note => !ids.includes(note.id));
  }

  protected onLinkSelected(scribble: Scribble, event: Event) {
    const select = event.target as HTMLSelectElement;
    const noteId = select.value;
    select.value = '';
    if (noteId) this.linkNote(scribble, noteId);
  }

  onSceneChange(event: Event, scribble: Scribble) {
    const canvasData = (event as CustomEvent<string>).detail;
    this.autosave.queue({ id: scribble.id, title: scribble.title, canvasData });
  }

  async remove(scribble: Scribble) {
    const confirmed = await this.dialogs.confirm({ title: 'Delete scribble', message: `Delete "${scribble.title}"? This cannot be undone.` });

    if (confirmed) {
      this.autosave.discard();
      this.store.remove(scribble.id);
      this.selected.set(null);
    }
  }

  private loadScopeNotes(scribble: Scribble) {
    this.noteService
      .getByScope({ scopeId: scribble.scopeId, scopeType: scribble.scopeType })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: notes => this.scopeNotes.set(notes),
        error: () => this.scopeNotes.set([]),
      });
  }

  private linkNote(scribble: Scribble, noteId: string) {
    this.scribbleService
      .link(scribble.id, noteId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.linkedByScribble.update(map => ({
            ...map,
            [scribble.id]: [...(map[scribble.id] ?? []), noteId],
          }));
          toast.success('Note linked');
        },
        error: (err: Error) => toast.error('Failed to link note', { description: err.message }),
      });
  }

  protected unlinkNote(scribble: Scribble, note: Note) {
    this.scribbleService
      .unlink(scribble.id, note.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.linkedByScribble.update(map => ({
            ...map,
            [scribble.id]: (map[scribble.id] ?? []).filter(id => id !== note.id),
          }));
          toast.success('Note unlinked');
        },
        error: (err: Error) => toast.error('Failed to unlink note', { description: err.message }),
      });
  }
}

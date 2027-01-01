import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Autosave } from '../../../shared/autosave';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, PencilRuler, Plus, Trash2, X } from 'lucide-angular';
import { toast } from '@spartan-ng/brain/sonner';
import { DetailHeaderComponent, SplitPanelComponent } from '../../../shared/ui/split-panel.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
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
  imports: [HlmButtonImports, LucideAngularModule, SplitPanelComponent, DetailHeaderComponent, EmptyStateComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // required — <excalidraw-widget> is not a known Angular element
  template: `
    <app-split-panel label="Scribbles" [detailOpen]="!!selected()">
      <button panelActions hlmBtn variant="ghost" size="icon" aria-label="New scribble" title="New scribble" (click)="createDraft()">
        <lucide-icon [img]="Plus" class="h-5 w-5" />
      </button>

      <div panelList class="space-y-1">
        @for (scribble of store.scribbles(); track scribble.id) {
          <button type="button" class="list-row" [class.is-active]="selected()?.id === scribble.id" (click)="select(scribble)">
            <span class="truncate" [title]="scribble.title">{{ scribble.title }}</span>
          </button>
        } @empty {
          @if (store.loading()) {
            <p class="px-1 text-muted-foreground">Loading…</p>
          } @else {
            <p class="px-1 pb-2 text-muted-foreground">No scribbles here yet.</p>
            <button hlmBtn (click)="createDraft()">Start a sketch</button>
          }
        }
      </div>

      @if (selected(); as scribble) {
        <app-detail-header backLabel="Back to scribbles" (back)="close()">
          <input aria-label="Scribble title" [value]="scribble.title" (blur)="saveTitle($event, scribble)" class="detail-title" />
          <button headerActions hlmBtn variant="ghost" size="icon" aria-label="Delete scribble" title="Delete scribble" (click)="remove(scribble)">
            <lucide-icon [img]="Trash2" class="h-4 w-4" />
          </button>
        </app-detail-header>
        @if (store.error(); as error) {
          <p role="alert" class="px-4 pb-2 text-sm text-destructive">{{ error }}</p>
        }

        <div class="flex flex-wrap items-center gap-2 px-3 pb-2 md:px-4">
          @for (note of linkedNotes(scribble.id); track note.id) {
            <span class="inline-flex max-w-full items-center gap-1 rounded-full bg-accent py-0.5 pl-3 pr-1 text-sm text-secondary-foreground">
              <span class="max-w-40 truncate">{{ note.title }}</span>
              <button type="button" class="p-1.5" [attr.aria-label]="'Unlink ' + note.title" (click)="unlinkNote(scribble, note)">
                <lucide-icon [img]="X" class="h-3.5 w-3.5" />
              </button>
            </span>
          }
          @if (linkableNotes(scribble.id).length > 0) {
            <span class="relative w-44">
              <select class="theme-select" aria-label="Link a note" (change)="onLinkSelected(scribble, $event)">
                <option value="">Link a note…</option>
                @for (note of linkableNotes(scribble.id); track note.id) {
                  <option [value]="note.id">{{ note.title }}</option>
                }
              </select>
            </span>
          }
        </div>

        <div class="relative min-h-0 flex-1 overflow-hidden border-t border-border">
          @for (id of [scribble.id]; track id) {
            <excalidraw-widget
              [attr.scene]="scribble.canvasData"
              [attr.theme]="theme.isDark() ? 'dark' : 'light'"
              (scenechange)="onSceneChange($event, scribble)"
              style="display:block; height:100%; width:100%;"
            ></excalidraw-widget>
          }
        </div>
      } @else {
        <app-empty-state [icon]="PencilRuler" heading="Pick a scribble" text="Choose a sketch from the list to open it, or start a new one." />
      }
    </app-split-panel>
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
  protected readonly PencilRuler = PencilRuler;
  protected readonly X = X;

  /** Notes of the selected scribble's scope, used for the link picker. */
  private readonly scopeNotes = signal<Note[]>([]);

  /**
   * (scribbleId → linked note ids). There is no API to list existing links,
   * so links are tracked client-side for this session (backend §3.6).
   */
  private readonly linkedByScribble = signal<Record<string, string[]>>({});

  // Excalidraw reports every stroke; only persist after a pause
  private canvas = ''; // the latest drawing; the widget only reads its scene attribute once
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
    const title = await this.dialogs.promptText({ title: 'New scribble', label: 'Title' });

    if (title) {
      this.store.create({ ...scope, title, canvasData: '{}' });
    }
  }

  select(scribble: Scribble) {
    if (scribble.id === this.selected()?.id) return;
    this.autosave.flush();
    this.selected.set(scribble);
    this.canvas = scribble.canvasData;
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
    this.canvas = canvasData;
    this.autosave.queue({ id: scribble.id, title: scribble.title, canvasData });
  }

  protected close() {
    this.autosave.flush();
    this.selected.set(null);
  }

  protected saveTitle(event: Event, scribble: Scribble) {
    const input = event.target as HTMLInputElement;
    const title = input.value.trim();
    if (!title) {
      input.value = scribble.title;
      return;
    }
    if (title === scribble.title) return;
    this.selected.set({ ...scribble, title });
    this.autosave.queue({ id: scribble.id, title, canvasData: this.canvas });
    this.autosave.flush();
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

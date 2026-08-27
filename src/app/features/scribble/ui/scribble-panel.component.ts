import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, signal } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { ScribbleStore } from '../data-access/scribble.store';

import { Scribble } from '../data-access/scribble.model';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';

@Component({
  selector: 'app-scribble-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // required — <excalidraw-widget> is not a known Angular element
  template: `
    <div class="flex h-full">
      <div class="w-64 border-r border-border p-3 space-y-2 overflow-y-auto">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-muted-foreground uppercase">Scribbles</span>
          <button hlmBtn variant="ghost" size="icon" (click)="createDraft()">
            <lucide-icon [img]="Plus" class="w-4 h-4" />
          </button>
        </div>
        @for (scribble of store.scribbles(); track scribble.id) {
          <button
            (click)="select(scribble)"
            class="w-full text-left rounded-md px-2 py-1.5 text-sm truncate"
            [class.bg-muted]="selected()?.id === scribble.id"
          >
            {{ scribble.title }}
          </button>
        }
      </div>

      <div class="flex-1 relative">
        @if (selected(); as scribble) {
          <div class="absolute top-2 right-2 z-10">
            <button hlmBtn variant="ghost" size="icon" (click)="remove(scribble)">
              <lucide-icon [img]="Trash2" class="w-4 h-4" />
            </button>
          </div>
          <excalidraw-widget
            [attr.scene]="scribble.canvasData"
            (scenechange)="onSceneChange($event, scribble)"
            style="display:block; height:100%; width:100%;"
          ></excalidraw-widget>
        } @else {
          <p class="p-4 text-muted-foreground text-sm">Select or create a scribble.</p>
        }
      </div>
    </div>
  `,
})
export class ScribblePanelComponent {
  protected readonly store = inject(ScribbleStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Scribble | null>(null);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  private readonly sceneChanges$ = new Subject<{ id: string; title: string; canvasData: string }>();

  private readonly dialogs = inject(DialogHelperService)

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      this.selected.set(null);
      if (scope) this.store.loadByScope(scope);
    });

    // debounce autosave — Excalidraw fires onChange on every stroke; only persist after a pause
    this.sceneChanges$
      .pipe(debounceTime(800), takeUntilDestroyed())
      .subscribe(payload => this.store.updateCanvas(payload));
  }

  async createDraft() {
    const scope = this.activeScope.scope();
    if (!scope) return;
    const title = await this.dialogs.promptText({title : "create Note",label : "title" })

    // const title = prompt('Scribble title') ?? 'Untitled';
    if (title) {
      this.store.create({ ...scope, title, canvasData: '{}' });
    }
  }

  select(scribble: Scribble) {
    this.selected.set(scribble);
  }

  onSceneChange(event: Event, scribble: Scribble) {
    const canvasData = (event as CustomEvent<string>).detail;
    this.sceneChanges$.next({ id: scribble.id, title: scribble.title, canvasData });
  }

  async remove(scribble: Scribble) {
    const confirmed = await this.dialogs.confirm({ title: 'Delete scribble', message: `Delete "${scribble.title}"?"  This cannot be undone.` });

    if (confirmed) {
      this.store.remove(scribble.id);
      this.selected.set(null);
    }
  }
}

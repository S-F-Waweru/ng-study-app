import { Component, DestroyRef, DOCUMENT, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FileText, LoaderCircle, LucideAngularModule, RefreshCw, Trash2, Upload } from 'lucide-angular';
import { toast } from '@spartan-ng/brain/sonner';
import { DocumentStore } from '../data-access/document.store';
import { AuthService } from '../../../core/auth/auth.service';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DocumentViewerComponent } from './document-viewer.component';
import { Document, INDEX_STATUS_LABELS, IndexStatus } from '../data-access/document.model';
import { IndexingService } from '../../../core/services/indexing.service';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';
import { DetailHeaderComponent, SplitPanelComponent } from '../../../shared/ui/split-panel.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';

@Component({
  selector: 'app-document-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, DocumentViewerComponent, SplitPanelComponent, DetailHeaderComponent, EmptyStateComponent, ],
  template: `
    <app-split-panel label="Documents" [detailOpen]="!!selected()">
      <ng-container ngProjectAs="[panelActions]">
        @if (auth.isAdmin()) {
          <button
            hlmBtn
            variant="ghost"
            size="icon"
            type="button"
            (click)="reindexStale()"
            title="Re-index outdated files for every user"
            aria-label="Re-index outdated files for every user"
          >
            <lucide-icon [img]="RefreshCw" class="h-4 w-4" />
          </button>
        }
        <button
          hlmBtn
          size="icon"
          type="button"
          (click)="fileInput.click()"
          [disabled]="store.uploading()"
          title="Upload a document"
          [attr.aria-label]="store.uploading() ? 'Uploading…' : 'Upload'"
        >
          <lucide-icon [img]="store.uploading() ? LoaderCircle : Upload" class="h-4 w-4" [class.animate-spin]="store.uploading()" />
        </button>
        <input #fileInput type="file" class="hidden" aria-label="Upload a document" (change)="onFileSelected($event)" />
      </ng-container>

      <div panelList>
        @if (store.error(); as error) {
          <p role="alert" class="px-1 pb-2 text-sm text-destructive">{{ error }}</p>
        }
        <ul class="space-y-1">
          @for (doc of store.documents(); track doc.id) {
            <li>
              <button
                type="button"
                class="list-row"
                [class.is-active]="selected()?.id === doc.id"
                [attr.aria-label]="'Preview ' + doc.filename"
                (click)="select(doc)"
              >
                <lucide-icon [img]="FileText" class="h-4 w-4 shrink-0 text-primary" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate" [title]="doc.filename">{{ doc.filename }}</span>
                  <span class="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <span [class]="statusClass(doc.indexStatus)">{{ statusLabel(doc.indexStatus) }}</span>
                    @if (isProcessing(doc.indexStatus) && store.polling()) {
                      <lucide-icon [img]="LoaderCircle" class="h-3 w-3 animate-spin" aria-label="Indexing" />
                    }
                    @if (doc.indexStatus === 'Indexed' && doc.pageCount) {
                      <span>· {{ doc.pageCount }} {{ doc.pageCount === 1 ? 'page' : 'pages' }}</span>
                    }
                  </span>
                </span>
              </button>
            </li>
          } @empty {
            <li class="px-1 text-muted-foreground">
              No documents here yet. Upload a PDF, Word, Excel, Markdown or image file and the chat can answer from it.
            </li>
          }
        </ul>
      </div>

      @if (selected(); as doc) {
        <app-detail-header backLabel="Back to documents" (back)="selected.set(null)">
          <h2 class="detail-title" [title]="doc.filename">{{ doc.filename }}</h2>
          <ng-container ngProjectAs="[headerActions]">
            <button hlmBtn variant="ghost" size="icon" type="button" (click)="reindex(doc)" title="Re-index document" aria-label="Re-index document">
              <lucide-icon [img]="RefreshCw" class="h-4 w-4" />
            </button>
            <button hlmBtn variant="ghost" size="icon" type="button" (click)="remove(doc)" title="Delete document" [attr.aria-label]="'Delete ' + doc.filename">
              <lucide-icon [img]="Trash2" class="h-4 w-4" />
            </button>
          </ng-container>
        </app-detail-header>
        @if (problem(); as message) {
          <p class="px-4 pb-2 text-sm text-warning">{{ message }}</p>
        }
        <app-document-viewer class="block min-h-0 flex-1 overflow-y-auto" [document]="doc" />
      } @else {
        <app-empty-state [icon]="FileText" heading="Pick a document" text="Choose a file from the list to read it here, or upload a new one." />
      }
    </app-split-panel>
  `,
})
export class DocumentPanelComponent {
  protected readonly store = inject(DocumentStore);
  protected readonly auth = inject(AuthService);
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly dialogs = inject(DialogHelperService);
  private readonly indexing = inject(IndexingService);

  protected readonly Upload = Upload;
  protected readonly FileText = FileText;
  protected readonly LoaderCircle = LoaderCircle;
  protected readonly RefreshCw = RefreshCw;
  protected readonly Trash2 = Trash2;

  protected readonly selected = signal<Document | null>(null);
  /** Why the chat can't read the open file; follows the live list, not the copy being previewed. */
  protected readonly problem = computed(() => {
    const doc = this.store.documents().find((d) => d.id === this.selected()?.id);
    if (doc?.indexStatus === 'Failed') return doc.extractionError ?? 'This file could not be indexed.';
    if (doc?.indexStatus === 'Skipped') {
      return "The chat can't use this file: no readable text was found in it.";
    }
    return null;
  });

  constructor() {
    // Load only when the active scope changes. untracked() keeps the store's
    // own state writes (scopeToken, loading, documents…) from being recorded
    // as dependencies of this effect, which would re-trigger it in a loop.
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) untracked(() => this.store.beginWatching(scope));
    });

    // The queue is only polled while this panel is on screen and the browser tab
    // is visible — a hidden tab must not keep requesting the document list.
    const doc = inject(DOCUMENT);
    fromEvent(doc, 'visibilitychange')
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        const scope = this.activeScope.scope();
        if (!scope) return;
        if (doc.hidden) this.store.endWatching();
        else this.store.beginWatching(scope);
      });

    inject(DestroyRef).onDestroy(() => this.store.endWatching());
  }

  protected statusLabel(status: IndexStatus): string {
    return INDEX_STATUS_LABELS[status];
  }

  protected statusClass(status: IndexStatus): string {
    switch (status) {
      case 'Indexed':
        return 'text-success';
      case 'Failed':
        return 'text-destructive';
      case 'Pending':
      case 'Extracting':
        return 'text-warning';
      default:
        return 'text-muted-foreground';
    }
  }

  protected isProcessing(status: IndexStatus): boolean {
    return status === 'Pending' || status === 'Extracting';
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const scope = this.activeScope.scope();
    if (file && scope) {
      this.store.upload({ scope, file });
    }
    input.value = ''; // allow re-selecting the same file later
  }

  select(doc: Document) {
    this.selected.set(doc);
  }

  /** Queue a background re-index for one document (e.g. after switching embedding models). */
  protected reindex(doc: Document) {
    const scope = this.activeScope.scope();
    if (!scope) return;
    this.indexing.reindex('document', doc.id).subscribe({
      next: result => {
        if (result.queued === 0) {
          toast.error('Nothing to re-index', { description: 'The document no longer exists on the server.' });
          return;
        }
        toast.success('Re-index queued', { description: doc.filename });
        this.store.markPending(doc.id);
        this.store.watchDocument(scope, doc.id);
      },
      error: (err: Error) => toast.error('Failed to queue re-index', { description: err.message }),
    });
  }

  /** Queue up to 500 sources whose chunks came from an older pipeline version. */
  protected reindexStale() {
    this.indexing.reindexStale().subscribe({
      next: result => {
        if (result.queued === 0) {
          toast.success('Everything is already up to date');
          return;
        }
        toast.success(`Re-index queued for ${result.queued} source(s)`);
        const scope = this.activeScope.scope();
        if (scope) this.store.loadByScope(scope);
      },
      error: (err: Error) => toast.error('Failed to queue re-index', { description: err.message }),
    });
  }

  /** Deletion removes the file from disk and queues chunk cleanup — always confirm first. */
  async remove(doc: Document) {
    const confirmed = await this.dialogs.confirm({
      title: 'Delete document',
      message: `Delete "${doc.filename}"? This cannot be undone.`,
    });
    if (!confirmed) return;

    this.store.remove(doc.id);
    if (this.selected()?.id === doc.id) this.selected.set(null);
  }
}

import { Component, DestroyRef, DOCUMENT, ElementRef, effect, inject, untracked, viewChild, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { Eye, FileText, LoaderCircle, LucideAngularModule, RefreshCw, Trash2, Upload } from 'lucide-angular';
import { toast } from '@spartan-ng/brain/sonner';
import { DocumentStore } from '../data-access/document.store';
import { AuthService } from '../../../core/auth/auth.service';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DocumentViewerComponent } from './document-viewer.component';
import { Document, INDEX_STATUS_LABELS, IndexStatus } from '../data-access/document.model';
import { IndexingService } from '../../../core/services/indexing.service';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

@Component({
  selector: 'app-document-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, DocumentViewerComponent, SketchBorderDirective],
  template: `
    <div class="h-full space-y-3 overflow-y-auto p-4">
      <div class="flex items-center justify-between">
        <span class="section-label">Documents</span>
        <div class="flex items-center gap-1">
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
              <lucide-icon [img]="RefreshCw" class="w-4 h-4" />
            </button>
          }
          <button
            hlmBtn
            size="sm"
            (click)="fileInputRef().nativeElement.click()"
            [disabled]="store.uploading()"
          >
            <lucide-icon [img]="Upload" class="w-4 h-4 mr-1" />
            {{ store.uploading() ? 'Uploading…' : 'Upload' }}
          </button>
        </div>
        <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" />
      </div>

      @if (store.error()) {
        <p class="text-sm text-destructive">{{ store.error() }}</p>
      }

      <ul class="space-y-1">
        @for (doc of store.documents(); track doc.id) {
          <li
            class="flex items-center justify-between rounded-sm border border-border bg-card px-3 py-2 transition-colors hover:bg-accent/25 rule-ink"
            appSketchBorder="rect"
            [sketchStrokeWidth]="1.2"
            [sketchRoughness]="1.15"
          >
            <div class="flex items-center gap-2 min-w-0">
              <lucide-icon [img]="FileText" class="w-4 h-4 text-primary shrink-0" />
              <div class="min-w-0">
                <p class="text-[0.95rem] text-card-foreground truncate">{{ doc.filename }}</p>
                <p class="flex flex-wrap items-center gap-x-1.5 text-[0.72rem] text-muted-foreground">
                  <span [class]="statusClass(doc.indexStatus)">{{ statusLabel(doc.indexStatus) }}</span>
                  @if (doc.indexStatus === 'Indexed') {
                    <span>· {{ doc.chunkCount }} {{ doc.chunkCount === 1 ? 'section' : 'sections' }}</span>
                    @if (doc.pageCount) {
                      <span>· {{ doc.pageCount }} {{ doc.pageCount === 1 ? 'page' : 'pages' }}</span>
                    }
                  }
                  @if (isProcessing(doc.indexStatus)) {
                    @if (store.polling()) {
                      <lucide-icon [img]="LoaderCircle" class="w-3 h-3 animate-spin" aria-label="Indexing" />
                    } @else {
                      <span class="italic">· still processing in the background</span>
                    }
                  }
                  @if (doc.extractionError) {
                    <span class="min-w-0 truncate text-destructive" [title]="doc.extractionError">
                      · {{ doc.extractionError }}
                    </span>
                  }
                </p>
              </div>
            </div>

            <div class="flex items-center">
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                type="button"
                (click)="reindex(doc)"
                title="Re-index document"
                aria-label="Re-index document"
              >
                <lucide-icon [img]="RefreshCw" class="w-4 h-4" />
              </button>
              <button hlmBtn variant="ghost" size="icon" [attr.aria-label]="'Preview ' + doc.filename" title="Preview" (click)="select(doc)">
                <lucide-icon [img]="Eye" class="w-4 h-4" />
              </button>
              <button hlmBtn variant="ghost" size="icon" [attr.aria-label]="'Delete ' + doc.filename" title="Delete" (click)="remove(doc)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
          </li>
        } @empty {
          <li class="text-sm text-muted-foreground">
            No documents here yet. Upload a PDF, Word, Excel, Markdown or image file and the chat can answer from it.
          </li>
        }
      </ul>

      <div class="flex-1">
        @if (selected(); as doc) {
          <app-document-viewer [document]="doc" />
        }
      </div>
    </div>
  `,
})
export class DocumentPanelComponent {
  protected readonly store = inject(DocumentStore);
  protected readonly auth = inject(AuthService);
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly dialogs = inject(DialogHelperService);
  private readonly indexing = inject(IndexingService);
  protected readonly fileInputRef = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly Upload = Upload;
  protected readonly FileText = FileText;
  protected readonly LoaderCircle = LoaderCircle;
  protected readonly RefreshCw = RefreshCw;
  protected readonly Trash2 = Trash2;
  protected readonly Eye = Eye;

  protected readonly selected = signal<Document | null>(null);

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

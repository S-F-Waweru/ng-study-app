import { Component, ElementRef, effect, inject, viewChild, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Upload, FileText, Trash2, Eye} from 'lucide-angular';
import { DocumentStore } from '../data-access/document.store';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DocumentViewerComponent } from './document-viewer.component';
import { Document } from '../data-access/document.model';

@Component({
  selector: 'app-document-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, DocumentViewerComponent],
  template: `
    <div class="p-4 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs font-medium text-muted-foreground uppercase">Documents</span>
        <button
          hlmBtn
          size="sm"
          (click)="fileInputRef().nativeElement.click()"
          [disabled]="store.uploading()"
        >
          <lucide-icon [img]="Upload" class="w-4 h-4 mr-1" />
          {{ store.uploading() ? 'Uploading…' : 'Upload' }}
        </button>
        <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" />
      </div>

      @if (store.error()) {
        <p class="text-sm text-red-600">{{ store.error() }}</p>
      }

      <ul class="space-y-1">
        @for (doc of store.documents(); track doc.id) {
          <li
            class="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2"
          >
            <div class="flex items-center gap-2 min-w-0">
              <lucide-icon [img]="FileText" class="w-4 h-4 text-muted-foreground shrink-0" />
              <span class="text-sm text-card-foreground truncate">{{ doc.filename }}</span>
            </div>

            <div>
                <button hlmBtn variant="ghost" size="icon" (click)="select(doc)">
                  <lucide-icon [img]="Eye" class="w-4 h-4" />
                </button>
                <button hlmBtn variant="ghost" size="icon" (click)="store.remove(doc.id)">
                  <lucide-icon [img]="Trash2" class="w-4 h-4" />
                </button>
            </div>

          </li>
        } @empty {
          <p class="text-xs text-muted-foreground">No documents in this scope yet.</p>
        }
      </ul>


      <div class="flex-1">
        @if (selected(); as doc) {
          <app-document-viewer [document]="doc" />
        } @else {
          <p class="p-4 text-muted-foreground text-sm">Select a document to preview.</p>
        }
      </div>
    </div>
  `,
})
export class DocumentPanelComponent {
  protected readonly store = inject(DocumentStore);
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly fileInputRef = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly Upload = Upload;
  protected readonly FileText = FileText;
  protected readonly Trash2 = Trash2;
  protected readonly Eye = Eye;

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) this.store.loadByScope(scope);
    });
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

  protected readonly selected = signal<Document | null>(null);

  select(doc: Document) {
    console.log(doc)
    this.selected.set(doc);
  }
}

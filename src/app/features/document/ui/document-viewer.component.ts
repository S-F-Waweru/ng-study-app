import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { DocumentService } from '../data-access/document.service';
import { Document } from '../data-access/document.model';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

type ViewerKind = 'pdf' | 'image' | 'text' | 'docx' | 'xlsx' | 'unsupported';

@Component({
  selector: 'app-document-viewer',
  standalone: true,
  imports: [NgxExtendedPdfViewerModule, SketchBorderDirective],
  template: `
    @if (error()) {
      <p class="p-4 text-sm text-destructive">{{ error() }}</p>
    } @else if (loading()) {
      <p class="p-4 text-sm text-muted-foreground">Loading preview…</p>
    } @else {
      @switch (kind()) {
        @case ('pdf') {
          @if (fileUrl(); as url) {
            <ngx-extended-pdf-viewer [src]="url" height="75vh" />
          }
        }
        @case ('image') {
          <img [src]="fileUrl()" class="max-w-full h-auto mx-auto" [alt]="document().filename" />
        }
        @case ('text') {
          <!-- reading surfaces adopt the book page, like the note editor -->
          <div
            class="mx-auto my-4 w-full max-w-[var(--editor-measure)] rule-ink"
            appSketchBorder="rect"
            [sketchStrokeWidth]="1.4"
            [sketchRoughness]="1.1"
          >
            <div class="book-page border-0">
              <pre class="whitespace-pre-wrap font-mono text-sm leading-relaxed">{{
                textContent()
              }}</pre>
            </div>
          </div>
        }
        @case ('docx') {
          <div
            class="mx-auto my-4 w-full max-w-[var(--editor-measure)] rule-ink"
            appSketchBorder="rect"
            [sketchStrokeWidth]="1.4"
            [sketchRoughness]="1.1"
          >
            <div class="book-page border-0">
              <div class="book-page__content" [innerHTML]="htmlContent()"></div>
            </div>
          </div>
        }
        @case ('xlsx') {
          <div class="p-4 overflow-auto" [innerHTML]="htmlContent()"></div>
        }
        @case ('unsupported') {
          <div class="p-4 text-muted-foreground text-sm">
            Preview not supported for this file type.
            <a [href]="fileUrl()" [download]="document().filename" class="text-primary underline"
              >Download it instead</a
            >
          </div>
        }
      }
    }
  `,
})
export class DocumentViewerComponent {
  readonly document = input.required<Document>();

  private readonly documentService = inject(DocumentService);
  /** Object URL of the downloaded file; the content endpoint itself needs the bearer token. */
  protected readonly fileUrl = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly kind = computed<ViewerKind>(() => this.detectKind(this.document()));
  protected readonly textContent = signal('');
  protected readonly htmlContent = signal('');

  constructor() {
    effect((onCleanup) => {
      const { id } = this.document();
      const kind = this.kind();
      let objectUrl: string | null = null;
      let cancelled = false;

      this.loading.set(true);
      this.error.set(null);
      this.fileUrl.set(null);
      this.textContent.set('');
      this.htmlContent.set('');

      const subscription = this.documentService.getContent(id).subscribe({
        next: async (blob) => {
          try {
            const preview = await this.toPreview(kind, blob);
            if (cancelled) return;
            if (kind === 'text') this.textContent.set(preview);
            else this.htmlContent.set(preview);
            objectUrl = URL.createObjectURL(blob);
            this.fileUrl.set(objectUrl);
          } catch {
            if (!cancelled) this.error.set("This file couldn't be previewed. It may be damaged.");
          }
          if (!cancelled) this.loading.set(false);
        },
        error: () => {
          this.error.set("Couldn't load this document. Try again in a moment.");
          this.loading.set(false);
        },
      });

      onCleanup(() => {
        cancelled = true;
        subscription.unsubscribe();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      });
    });
  }

  private async toPreview(kind: ViewerKind, blob: Blob): Promise<string> {
    switch (kind) {
      case 'text':
        return blob.text();
      case 'docx':
        return (await mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() })).value;
      case 'xlsx': {
        const workbook = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
        return XLSX.utils.sheet_to_html(workbook.Sheets[workbook.SheetNames[0]]);
      }
      default:
        return '';
    }
  }

  /** Prefer the MIME type reported by the API; fall back to the extension for old records. */
  private detectKind(document: Document): ViewerKind {
    const type = document.contentType?.toLowerCase() ?? '';
    if (type.includes('pdf')) return 'pdf';
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('text/')) return 'text';
    if (type.includes('wordprocessingml') || type === 'application/msword') return 'docx';
    if (type.includes('spreadsheetml') || type.includes('csv')) return 'xlsx';

    const ext = document.filename.toLowerCase().split('.').pop();
    if (ext === 'pdf') return 'pdf';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext ?? '')) return 'image';
    if (['txt', 'md'].includes(ext ?? '')) return 'text';
    if (ext === 'docx') return 'docx';
    if (['xlsx', 'csv'].includes(ext ?? '')) return 'xlsx';
    return 'unsupported';
  }
}

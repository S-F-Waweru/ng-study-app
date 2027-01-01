import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
    @switch (kind()) {
      @case ('pdf') {
        <ngx-extended-pdf-viewer [src]="fileUrl()" height="100%" useBrowserLocale="true" />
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
            <pre class="whitespace-pre-wrap font-mono text-sm leading-relaxed">{{ textContent() }}</pre>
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
          <a [href]="fileUrl()" target="_blank" class="text-primary underline">Download instead</a>
        </div>
      }
    }
  `,
})
export class DocumentViewerComponent {
  readonly document = input.required<Document>();

  private readonly http = inject(HttpClient);
  private readonly documentService = inject(DocumentService);
  protected readonly fileUrl = computed(() =>
    this.documentService.getContentUrl(this.document().id),
  );
  protected readonly kind = computed<ViewerKind>(() => this.detectKind(this.document()));
  protected readonly textContent = signal('');
  protected readonly htmlContent = signal('');

  constructor() {
    effect(() => {
      const kind = this.kind();
      const url = this.fileUrl();

      if (kind === 'text') {
        this.http
          .get(url, { responseType: 'text' })
          .subscribe((text) => this.textContent.set(text));
      }
      if (kind === 'docx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe(async (buffer) => {
          const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
          this.htmlContent.set(result.value);
        });
      }
      if (kind === 'xlsx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe((buffer) => {
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          this.htmlContent.set(XLSX.utils.sheet_to_html(firstSheet));
        });
      }
    });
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

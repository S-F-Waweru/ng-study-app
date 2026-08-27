import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { environment } from '../../../../environments/environment';
import { Document } from '../data-access/document.model';

type ViewerKind = 'pdf' | 'image' | 'text' | 'docx' | 'xlsx' | 'unsupported';

@Component({
  selector: 'app-document-viewer',
  standalone: true,
  imports: [NgxExtendedPdfViewerModule],
  template: `
    @switch (kind()) {
      @case ('pdf') {
        <ngx-extended-pdf-viewer [src]="fileUrl()" height="100%" useBrowserLocale="true" />
      }
      @case ('image') {
        <img [src]="fileUrl()" class="max-w-full h-auto mx-auto" [alt]="document().filename" />
      }
      @case ('text') {
        <pre class="p-4 text-sm whitespace-pre-wrap text-foreground">{{ textContent() }}</pre>
      }
      @case ('docx') {
        <div class="prose prose-sm max-w-none p-4" [innerHTML]="htmlContent()"></div>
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
  protected readonly fileUrl = computed(
    () => `${environment.apiUrl}/documents/${this.document().id}/content`,
  );
  protected readonly kind = computed<ViewerKind>(() => this.detectKind(this.document().filename));
  protected readonly textContent = signal('');
  protected readonly htmlContent = signal('');

  constructor() {
    effect(() => {
      const kind = this.kind();
      const url = this.fileUrl();

      console.log(`Hti si the kind of thisng that i want to see`)
      console.log(kind, url)

      if (kind === 'text') {
        this.http
          .get(url, { responseType: 'text' })
          .subscribe((text) => this.textContent.set(text));
      }
      if (kind === 'docx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe(async (buffer) => {
          console.log(buffer)
          const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
          this.htmlContent.set(result.value);
        });
      }
      if (kind === 'xlsx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe((buffer) => {
          console.log(buffer)
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          this.htmlContent.set(XLSX.utils.sheet_to_html(firstSheet));
        });
      }
    });
  }

  private detectKind(filename: string): ViewerKind {
    const ext = filename.toLowerCase().split('.').pop();
    if (ext === 'pdf') return 'pdf';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext ?? '')) return 'image';
    if (['txt', 'md'].includes(ext ?? '')) return 'text';
    if (ext === 'docx') return 'docx';
    if (['xlsx', 'csv'].includes(ext ?? '')) return 'xlsx';
    return 'unsupported';
  }
}

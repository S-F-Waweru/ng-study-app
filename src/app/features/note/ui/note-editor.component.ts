import { Component, ElementRef, OnDestroy, OnInit, effect, inject, input, output, viewChild } from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Markdown } from 'tiptap-markdown';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Bold, Italic, List, Table as TableIcon, Image as ImageIcon, Link2, Download } from 'lucide-angular';
import { Table } from '@tiptap/extension-table';
import { DialogHelperService } from '../../../shared/services/dialog-helper.service';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

@Component({
  selector: 'app-note-editor',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, SketchBorderDirective],
  styles: `
    :host {
      display: block;
      flex: 1 1 auto;
      min-height: 0;
    }
  `,
  template: `
    <div
      class="note-editor rule-ink"
      appSketchBorder="rect"
      [sketchStrokeWidth]="1.3"
      [sketchRoughness]="1.15"
    >
      <div class="note-editor__toolbar">
        <button hlmBtn variant="ghost" size="icon" aria-label="Bold" title="Bold" (click)="editor.chain().focus().toggleBold().run()">
          <lucide-icon [img]="Bold" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Italic" title="Italic" (click)="editor.chain().focus().toggleItalic().run()">
          <lucide-icon [img]="Italic" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Bulleted list" title="Bulleted list" (click)="editor.chain().focus().toggleBulletList().run()">
          <lucide-icon [img]="List" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Insert table" title="Insert table" (click)="insertTable()">
          <lucide-icon [img]="TableIcon" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Insert image" title="Insert image" (click)="insertImage()">
          <lucide-icon [img]="ImageIcon" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Insert link" title="Insert link" (click)="insertLink()">
          <lucide-icon [img]="Link2" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" aria-label="Download as Markdown" title="Download as Markdown" (click)="exportMarkdown()" class="ml-auto">
          <lucide-icon [img]="Download" class="w-4 h-4" />
        </button>
      </div>
      <div #editorHost class="note-editor__scroll"></div>
    </div>
  `,
})
export class NoteEditorComponent implements OnInit, OnDestroy {
  readonly content = input<string>(''); // stored as markdown
  readonly contentChange = output<string>();

  private readonly hostRef = viewChild.required<ElementRef<HTMLDivElement>>('editorHost');
  editor!: Editor;

  protected readonly Bold = Bold;
  protected readonly Italic = Italic;
  protected readonly List = List;
  protected readonly TableIcon = TableIcon;
  protected readonly ImageIcon = ImageIcon;
  protected readonly Link2 = Link2;
  protected readonly Download = Download;

  ngOnInit() {
    this.editor = new Editor({
      element: this.hostRef().nativeElement,
      extensions: [
        StarterKit,
        Table.configure({ resizable: true }),
        TableRow,
        TableHeader,
        TableCell,
        Image,
        Link,
        Markdown.configure({ html: true }),
      ],
      content: this.content(), // tiptap-markdown parses markdown input directly
      onUpdate: ({ editor }) => {
        const markdown = (this.editor.storage as any).markdown.getMarkdown();
        this.contentChange.emit(markdown);
      },
    });
  }

  private readonly dialogs = inject(DialogHelperService);

  ngOnDestroy() {
    this.editor.destroy();
  }

  insertTable() {
    this.editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }

  async insertImage() {
    const url  = await this.dialogs.promptText({title:'Insert Image URL', label:"Image URL"})
    // acceptable here — a URL prompt is low-stakes; swap for the dialog if you want full consistency
    if (url) this.editor.chain().focus().setImage({ src: url }).run();
  }

  async insertLink() {
    const url  = await this.dialogs.promptText({title:'Insert Link URL', label:"Link URL"})
    if (url) this.editor.chain().focus().setLink({ href: url }).run();
  }

  exportMarkdown() {
    const markdown = (this.editor.storage as any).markdown.getMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'note.md';
    link.click();
  }
}

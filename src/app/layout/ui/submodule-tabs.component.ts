import { Component, model } from '@angular/core';
import { FileText, LucideAngularModule, LucideIconData, MessageSquare, NotebookPen, PencilRuler } from 'lucide-angular';

export type Tab = 'notes' | 'documents' | 'scribbles' | 'chat';

/** Pill tabs: a thumb-reach bar with icons on phones, plain labels from `md` up. */
@Component({
  selector: 'app-submodule-tabs',
  imports: [LucideAngularModule],
  template: `
    <div role="tablist" aria-label="Workspace sections" class="tray max-md:lift-2">
      @for (t of tabs; track t.key) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tab() === t.key"
          class="flex min-h-12 flex-1 flex-col items-center justify-center rounded-lg text-xs text-muted-foreground transition-colors min-[360px]:text-sm hover:text-foreground aria-selected:bg-primary aria-selected:text-primary-foreground md:min-h-10 md:flex-none md:px-5 md:text-base md:font-medium"
          (click)="tab.set(t.key)"
        >
          <lucide-icon [img]="t.icon" class="h-5 w-5 md:hidden" />
          {{ t.label }}
        </button>
      }
    </div>
  `,
})
export class SubmoduleTabsComponent {
  readonly tab = model.required<Tab>();
  protected readonly tabs: { key: Tab; label: string; icon: LucideIconData }[] = [
    { key: 'notes', label: 'Notes', icon: NotebookPen },
    { key: 'documents', label: 'Documents', icon: FileText },
    { key: 'scribbles', label: 'Scribbles', icon: PencilRuler },
    { key: 'chat', label: 'Chat', icon: MessageSquare },
  ];
}

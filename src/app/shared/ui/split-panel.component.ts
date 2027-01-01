import { Component, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';

/**
 * List + detail layout shared by notes, documents and scribbles.
 * Phones show one pane at a time; from `md` up both sit side by side.
 * Slots: `[panelActions]` (list header buttons), `[panelList]` (rows), default (the open item).
 */
@Component({
  selector: 'app-split-panel',
  template: `
    <div class="flex h-full gap-3">
      <section
        [attr.aria-label]="label()"
        [class.max-md:hidden]="detailOpen()"
        class="surface shrink-0 overflow-hidden max-md:mx-3 max-md:mb-3 max-md:flex-1 md:w-60 2xl:w-72"
      >
        <div class="h-full overflow-y-auto p-3">
          <div class="mb-1 flex min-h-10 items-center justify-between gap-2 pl-3">
            <span class="section-label">{{ label() }}</span>
            <div class="flex items-center gap-1"><ng-content select="[panelActions]" /></div>
          </div>
          <ng-content select="[panelList]" />
        </div>
      </section>
      <section
        [class.max-md:hidden]="!detailOpen()"
        class="surface flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden max-md:mx-3 max-md:mb-3"
      >
        <ng-content />
      </section>
    </div>
  `,
})
export class SplitPanelComponent {
  readonly label = input.required<string>();
  readonly detailOpen = input.required<boolean>();
}

/** Title row of the open item: back (phones only), title, then `[headerActions]`. */
@Component({
  selector: 'app-detail-header',
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <header
      class="flex min-h-14 shrink-0 items-center gap-1 px-2 md:px-4"
    >
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        class="md:hidden"
        [attr.aria-label]="backLabel()"
        (click)="back.emit()"
      >
        <lucide-icon [img]="ArrowLeft" class="h-5 w-5" />
      </button>
      <div class="min-w-0 flex-1"><ng-content /></div>
      <ng-content select="[headerActions]" />
    </header>
  `,
})
export class DetailHeaderComponent {
  readonly backLabel = input.required<string>();
  readonly back = output<void>();
  protected readonly ArrowLeft = ArrowLeft;
}

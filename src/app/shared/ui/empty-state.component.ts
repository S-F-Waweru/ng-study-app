import { Component, input } from '@angular/core';
import { LucideAngularModule, LucideIconData } from 'lucide-angular';

/** Centred message for a pane with nothing in it. Buttons go in the content slot. */
@Component({
  selector: 'app-empty-state',
  imports: [LucideAngularModule],
  host: { class: 'flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center' },
  template: `
    <div
      class="lift-1 flex h-14 w-14 items-center justify-center rounded-xl bg-accent text-accent-foreground"
    >
      <lucide-icon [img]="icon()" class="h-6 w-6" />
    </div>
    <div class="space-y-1">
      <p class="font-display text-2xl text-foreground">{{ heading() }}</p>
      <p class="mx-auto max-w-md text-base text-muted-foreground">{{ text() }}</p>
    </div>
    <ng-content />
  `,
})
export class EmptyStateComponent {
  readonly icon = input.required<LucideIconData>();
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
}

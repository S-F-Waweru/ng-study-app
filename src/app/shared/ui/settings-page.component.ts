import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';

/** Frame for the full-page settings screens. `[pageActions]` sits in the sticky header. */
@Component({
  selector: 'app-settings-page',
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="h-dvh bg-backdrop md:p-3 xl:p-5">
     <div class="lift-3 h-full overflow-y-auto bg-frame md:rounded-[2rem]">
      <header class="sticky top-0 z-10 flex h-16 items-center gap-3 px-3 backdrop-blur-md md:h-20 md:px-5">
        <div class="tray">
          <a routerLink="/" class="tray-item" aria-label="Back to workspaces">
            <lucide-icon [img]="ArrowLeft" class="h-5 w-5" />
          </a>
        </div>
        <h1 class="min-w-0 flex-1 truncate text-2xl md:text-3xl">{{ heading() }}</h1>
        <ng-content select="[pageActions]" />
      </header>
      <main class="mx-auto w-full max-w-2xl space-y-4 p-3 pb-16 sm:space-y-6 sm:p-6">
        <ng-content />
      </main>
     </div>
    </div>
  `,
})
export class SettingsPageComponent {
  readonly heading = input.required<string>();
  protected readonly ArrowLeft = ArrowLeft;
}

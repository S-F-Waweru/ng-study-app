import { Component, input } from '@angular/core';

/** Shared frame for the signed-out screens: one panel on the backdrop. */
import { AppLogoComponent } from '../../shared/ui/app-logo.component';

@Component({
  selector: 'app-auth-page',
  imports: [AppLogoComponent],
  template: `
    <main class="flex min-h-dvh flex-col items-center justify-center gap-6 bg-backdrop px-4 py-10">
      <section class="lift-3 w-full max-w-md space-y-6 rounded-[2rem] bg-frame p-6 sm:p-10">
        <app-logo />
        <header class="space-y-1">
          <h1 class="font-display text-3xl">{{ heading() }}</h1>
          @if (intro(); as text) {
            <p class="text-sm text-muted-foreground">{{ text }}</p>
          }
        </header>
        <ng-content />
      </section>
    </main>
  `,
})
export class AuthPageComponent {
  readonly heading = input.required<string>();
  readonly intro = input<string>();
}

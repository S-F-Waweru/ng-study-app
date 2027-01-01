import { Component, input } from '@angular/core';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';

/** Shared frame for the signed-out screens: the notebook cover with one page on it. */
@Component({
  selector: 'app-auth-page',
  imports: [SketchBorderDirective],
  template: `
    <main
      class="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background bg-art-wash px-4 py-10"
    >
      <span
        class="font-display inline-block -rotate-1 rounded-[2px] bg-accent/80 px-2 text-4xl font-bold leading-none tracking-wide text-foreground"
      >
        StudyApp
      </span>
      <section
        class="w-full max-w-sm space-y-5 bg-card p-6 text-card-foreground rule-ink"
        appSketchBorder="rect"
        [sketchStrokeWidth]="1.5"
        [sketchRoughness]="1.1"
      >
        <header class="space-y-1">
          <h1 class="font-display text-2xl font-semibold">{{ heading() }}</h1>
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

import { Component } from '@angular/core';
import { LucideAngularModule, NotebookText } from 'lucide-angular';

@Component({
  selector: 'app-logo',
  imports: [LucideAngularModule],
  host: { class: 'block' },
  template: `
    <span role="img" aria-label="StudyApp" class="lift-1 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
      <lucide-icon [img]="NotebookText" class="h-6 w-6" />
    </span>
  `,
})
export class AppLogoComponent {
  protected readonly NotebookText = NotebookText;
}

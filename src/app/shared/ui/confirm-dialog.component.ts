import { Component, inject } from '@angular/core';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';

export interface ConfirmDialogContext {
  title: string;
  message: string;
  confirmLabel?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [...HlmDialogImports, ...HlmButtonImports],
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle class="font-display">{{ context.title }}</h3>
      <p hlmDialogDescription>{{ context.message }}</p>
    </hlm-dialog-header>
    <hlm-dialog-footer>
      <button hlmBtn variant="ghost" (click)="dialogRef.close(false)">Cancel</button>
      <button hlmBtn variant="destructive" (click)="dialogRef.close(true)">{{ context.confirmLabel ?? 'Delete' }}</button>
    </hlm-dialog-footer>
  `,
})
export class ConfirmDialogComponent {
  protected readonly dialogRef = inject(BrnDialogRef<boolean>);
  protected readonly context = injectBrnDialogContext<ConfirmDialogContext>();
}

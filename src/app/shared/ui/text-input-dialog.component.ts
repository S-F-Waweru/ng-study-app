import { Component, inject, signal } from '@angular/core';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { FormsModule } from '@angular/forms';

export interface TextInputDialogContext {
  title: string;
  label: string;
  initialValue?: string;
  confirmLabel?: string;
}

@Component({
  selector: 'app-text-input-dialog',
  standalone: true,
  imports: [...HlmDialogImports, ...HlmButtonImports, ...HlmInputImports, FormsModule],
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle class="font-display">{{ context.title }}</h3>
    </hlm-dialog-header>
    <div class="py-2">
      <label for="text-input-value" class="text-sm text-muted-foreground">{{ context.label }}</label>
      <input hlmInput id="text-input-value" class="w-full mt-1" [(ngModel)]="value" (keyup.enter)="confirm()" autofocus />
    </div>
    <hlm-dialog-footer>
      <button hlmBtn variant="ghost" (click)="dialogRef.close(null)">Cancel</button>
      <button hlmBtn (click)="confirm()" [disabled]="!value().trim()">
        {{ context.confirmLabel ?? 'Save' }}
      </button>
    </hlm-dialog-footer>
  `,
})
export class TextInputDialogComponent {
  protected readonly dialogRef = inject(BrnDialogRef<string | null>);
  protected readonly context = injectBrnDialogContext<TextInputDialogContext>();
  protected readonly value = signal(this.context.initialValue ?? '');

  confirm() {
    if (this.value().trim()) this.dialogRef.close(this.value().trim());
  }
}


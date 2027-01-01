// workspace-form-dialog.component.ts
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';

export interface WorkspaceFormData {
  mode: 'create' | 'edit';
  id?: string;
  name?: string;
}

@Component({
  selector: 'app-workspace-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ...HlmDialogImports, ...HlmButtonImports, ...HlmLabelImports, ...HlmInputImports],
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle class="font-display">{{ context.mode === 'edit' ? 'Rename Workspace' : 'New Workspace' }}</h3>
      <p hlmDialogDescription>
        {{ context.mode === 'edit' ? 'Update the workspace name.' : 'Give your workspace a name.' }}
      </p>
    </hlm-dialog-header>

    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4 py-2">
      <div class="space-y-1.5">
        <label hlmLabel for="name">Name</label>
        <input hlmInput id="name" formControlName="name" placeholder="e.g. Marketing" class="w-full" />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <p class="text-xs text-red-600">Name is required.</p>
        }
      </div>

      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="dialogRef.close()">Cancel</button>
        <button hlmBtn type="submit" [disabled]="form.invalid || submitting()">
          {{ submitting() ? 'Saving…' : context.mode === 'edit' ? 'Save' : 'Create' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class WorkspaceFormDialogComponent {
  protected readonly context = injectBrnDialogContext<WorkspaceFormData>();
  protected readonly dialogRef = inject(BrnDialogRef<{ name: string } | null>);
  private readonly fb = inject(FormBuilder);

  protected readonly submitting = signal(false);

  protected readonly form = this.fb.group({
    name: [this.context.name ?? '', [Validators.required, Validators.minLength(2)]],
  });

  submit() {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.dialogRef.close({ name: this.form.value.name!.trim() });
  }
}

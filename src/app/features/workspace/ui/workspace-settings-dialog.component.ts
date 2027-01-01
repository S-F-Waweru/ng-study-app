import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { UpdateWorkspaceRequest, Workspace } from '../data-access/workspace.model';

export interface WorkspaceSettingsContext {
  workspace: Workspace;
}

/**
 * Edit a workspace's name, description and custom instructions.
 * The last two are the workspace-level AI context that the backend pins into
 * the system prompt of every chat in this workspace (backend §3.7 / §6.4).
 */
@Component({
  selector: 'app-workspace-settings-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ...HlmDialogImports,
    ...HlmButtonImports,
    ...HlmLabelImports,
    ...HlmInputImports,
    SketchBorderDirective,
  ],
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle class="font-display">Workspace settings</h3>
      <p hlmDialogDescription>
        Description and custom instructions are used as AI context in every chat in this workspace.
      </p>
    </hlm-dialog-header>

    <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4 py-2">
      <div class="space-y-1.5">
        <label hlmLabel for="ws-name">Name</label>
        <input hlmInput id="ws-name" formControlName="name" maxlength="200" class="w-full" />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <p class="text-xs text-destructive">Name is required (min 2 characters).</p>
        }
      </div>

      <div class="space-y-1.5">
        <label hlmLabel for="ws-description">Description</label>
        <textarea
          id="ws-description"
          formControlName="description"
          rows="3"
          maxlength="2000"
          appSketchBorder
          class="w-full resize-y rounded-[3px] border border-input bg-background px-3 py-2 text-sm text-foreground outline-none"
        ></textarea>
        <p class="text-xs text-muted-foreground">
          Pinned into the system prompt of every chat in this workspace. Leave empty to clear.
        </p>
      </div>

      <div class="space-y-1.5">
        <label hlmLabel for="ws-instructions">Custom instructions</label>
        <textarea
          id="ws-instructions"
          formControlName="customInstructions"
          rows="4"
          maxlength="4000"
          appSketchBorder
          class="w-full resize-y rounded-[3px] border border-input bg-background px-3 py-2 text-sm text-foreground outline-none"
        ></textarea>
        <p class="text-xs text-muted-foreground">
          How the assistant should behave here, e.g. "Always explain with kubectl examples." Leave empty to clear.
        </p>
      </div>

      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="dialogRef.close(null)">Cancel</button>
        <button hlmBtn type="submit" [disabled]="form.invalid || submitting()">
          {{ submitting() ? 'Saving…' : 'Save' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class WorkspaceSettingsDialogComponent {
  protected readonly context = injectBrnDialogContext<WorkspaceSettingsContext>();
  protected readonly dialogRef = inject(BrnDialogRef<UpdateWorkspaceRequest | null>);
  private readonly fb = inject(FormBuilder);

  protected readonly submitting = signal(false);

  protected readonly form = this.fb.group({
    name: [this.context.workspace.name, [Validators.required, Validators.minLength(2)]],
    description: [this.context.workspace.description ?? ''],
    customInstructions: [this.context.workspace.customInstructions ?? ''],
  });

  submit() {
    if (this.form.invalid) return;
    this.submitting.set(true);

    const { name, description, customInstructions } = this.form.getRawValue();
    this.dialogRef.close({
      name: name!.trim(),
      // ""/whitespace clears the stored value server-side; a value replaces it.
      description: description?.trim() ?? '',
      customInstructions: customInstructions?.trim() ?? '',
    });
  }
}

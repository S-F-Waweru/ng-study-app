import { Injectable, inject } from '@angular/core';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { firstValueFrom } from 'rxjs';
import {
  ConfirmDialogComponent,
  ConfirmDialogContext,
} from '../ui/confirm-dialog.component';
import {
  TextInputDialogComponent,
  TextInputDialogContext,
} from '../ui/text-input-dialog.component';

@Injectable({ providedIn: 'root' })
export class DialogHelperService {
  private readonly dialogService = inject(HlmDialogService);

  async confirm(context: ConfirmDialogContext): Promise<boolean> {
    const ref = this.dialogService.open(ConfirmDialogComponent, { context });
    const result = await firstValueFrom(ref.closed$);
    return result === true;
  }

  async promptText(context: TextInputDialogContext): Promise<string | null> {
    const ref = this.dialogService.open(TextInputDialogComponent, { context });
    const result = await firstValueFrom(ref.closed$);
    return (result as string) ?? null;
  }
}

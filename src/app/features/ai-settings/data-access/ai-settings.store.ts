import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { AiSettingsService } from './ai-settings.service';
import { AiSettingsDto, AiTestReport, TestAiRequest, UpdateAiSettingsRequest } from './ai-settings.model';

interface AiSettingsState {
  settings: AiSettingsDto | null;
  loading: boolean;
  saving: boolean;
  testing: boolean;
  report: AiTestReport | null;
  error: string | null;
}

const initialState: AiSettingsState = {
  settings: null,
  loading: false,
  saving: false,
  testing: false,
  report: null,
  error: null,
};

export const AiSettingsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(AiSettingsService)) => ({
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          service.getSettings().pipe(
            tapResponse({
              next: settings => patchState(store, { settings, loading: false }),
              error: (err: Error) => patchState(store, { error: err.message, loading: false }),
            }),
          ),
        ),
      ),
    ),

    save: rxMethod<UpdateAiSettingsRequest>(
      pipe(
        tap(() => patchState(store, { saving: true, error: null })),
        exhaustMap(request =>
          service.updateSettings(request).pipe(
            tapResponse({
              next: settings => {
                patchState(store, { settings, saving: false });
                toast.success('AI settings saved', { description: 'Changes apply to the next chat message.' });
              },
              error: (err: Error) => {
                patchState(store, { error: err.message, saving: false });
                toast.error('Failed to save AI settings', { description: err.message });
              },
            }),
          ),
        ),
      ),
    ),

    test: rxMethod<TestAiRequest>(
      pipe(
        tap(() => patchState(store, { testing: true, error: null, report: null })),
        exhaustMap(request =>
          service.testConnection(request).pipe(
            tapResponse({
              next: report => patchState(store, { report, testing: false }),
              error: (err: Error) => {
                patchState(store, { error: err.message, testing: false });
                toast.error('Connection test failed', { description: err.message });
              },
            }),
          ),
        ),
      ),
    ),

    clearReport() {
      patchState(store, { report: null });
    },
  })),
);

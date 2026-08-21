import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { Scope } from '../models/scope.model';

interface ActiveScopeState {
  scope: Scope | null;
  label: string | null; // display name of the active Workspace/Folder, for the shell header
}

const initialState: ActiveScopeState = { scope: null, label: null };

export const ActiveScopeStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ scope }) => ({
    hasActiveScope: computed(() => scope() !== null),
  })),
  withMethods(store => ({
    setScope(scope: Scope, label: string) {
      patchState(store, { scope, label });
    },
    clearScope() {
      patchState(store, initialState);
    },
  }))
);

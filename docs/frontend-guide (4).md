# Frontend Build Guide — Angular, Step by Step

Complete path from `ng new` to a working frontend, one module at a time. Continues module-by-module (Workspace → Folder → Note → Document → Scribble → Chat) as each is built, appended to this same file going forward.

**Stack:** Angular 22, Tailwind CSS v4, spartan-ng (`brain`/`helm`), lucide icons, `@ngrx/signals` for state, lazy-loaded feature routes, per-environment config.

**Overall build order:**
```
1. Project scaffold + tokenized theming                                    (Step 1)
2. Base components + folder conventions                                    (Step 2)
3. Core layer: env config, ApiResponse, ApiService, Scope, ActiveScopeStore (Step 3)
4. Workspace feature
5. Folder feature (recursive)
6. Note feature
7. Document feature (upload)
8. Scribble feature (Excalidraw wrapper)
9. Chat feature
10. Shell + navigation, tying every submodule to the active scope
```

---


Reusable base project — usable as the starting point for any future Angular project.

**Versions targeted:** Angular 22 (signal-first: zoneless default, OnPush default, Signal Forms stable), Tailwind CSS v4 (CSS-first config, no `tailwind.config.ts` needed), spartan-ng's current two-layer `brain`/`helm` architecture.

---

## Step 1: Project Setup + Tokenized Theming

**Why tokens, not hardcoded Tailwind classes**
Hardcoding `bg-blue-600` everywhere means a rebrand/tenant-switch touches every component. Instead, colors/radius/shadow/spacing are CSS custom properties (tokens), referenced by Tailwind — not fixed values. Swapping a tenant's theme becomes: change token values in one place (or swap a `data-theme` attribute), no component changes.

**Why this enables easy multitenancy later**
Each tenant = one token set. Switching tenant = swap `data-theme="tenant-x"` on `<html>` at runtime — no rebuild.

**What changed from older Angular/Tailwind/spartan setups**
- Tailwind v4 config lives in **CSS** (`@theme` block), not `tailwind.config.ts` — no separate config file needed for basic token wiring.
- spartan-ng is now installed as **two packages**: `@spartan-ng/brain` (headless behavior/accessibility) + `@spartan-ng/helm` (styled layer, copied into your codebase, shadcn-style — you own and edit it directly).
- spartan-ng ships its own **semantic token names** (`background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `border`, `ring`) — best to adopt these directly rather than inventing parallel ones, so generated Helm components stay in sync with your tokens automatically.
- New components default to **OnPush + signals**; Zone.js is off by default.

---

### 1.1 — Scaffold the Angular project

```bash
npm install -g @angular/cli
ng new app-starter --routing --style=css --ssr=false
cd app-starter
```
Angular 22 defaults already give you: standalone components, zoneless change detection, OnPush.

### 1.2 — Install Tailwind CSS v4

```bash
npm install tailwindcss @tailwindcss/postcss postcss
```

`.postcssrc.json` (project root):
```json
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}
```

### 1.3 — Install Angular CDK + spartan-ng (brain + helm)

```bash
npm install @angular/cdk
npm install -D @spartan-ng/cli
npx nx g @spartan-ng/cli:init      # or: ng g @spartan-ng/cli:init (non-Nx projects)
```
This wires up the Tailwind preset, dependencies, and theme scaffolding for you.

Install lucide icons (via spartan's `ng-icons` integration, which the init step wires up) or directly:
```bash
npm install lucide-angular
```

### 1.4 — Global styles: Tailwind layers + spartan preset + your tokens

`src/styles.css`
```css
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css";

@import "@spartan-ng/brain/hlm-tailwind-preset.css";

@import "./styles/tokens.css";
```

### 1.5 — Design tokens, CSS-first (Tailwind v4 `@theme`)

`src/styles/tokens.css`
```css
:root {
  /* Semantic tokens — spartan-ng convention, HSL triples for opacity modifiers */
  --background: 0 0% 100%;
  --foreground: 222 20% 12%;
  --card: 0 0% 100%;
  --card-foreground: 222 20% 12%;

  --primary: 222 89% 55%;
  --primary-foreground: 0 0% 100%;
  --secondary: 210 20% 92%;
  --secondary-foreground: 222 20% 20%;
  --muted: 210 20% 95%;
  --muted-foreground: 222 10% 45%;

  --border: 220 14% 88%;
  --ring: 222 89% 55%;

  /* Radius */
  --radius: 0.5rem;

  /* Shadow */
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 2px 8px 0 rgb(0 0 0 / 0.08);
  --shadow-lg: 0 8px 24px 0 rgb(0 0 0 / 0.12);

  /* Spacing scale unit */
  --spacing-unit: 0.25rem;
}

.dark {
  --background: 222 20% 10%;
  --foreground: 0 0% 96%;
  --card: 222 18% 13%;
  --card-foreground: 0 0% 96%;
  --border: 222 14% 22%;
}

/* Example tenant override — swap via data-theme="tenant-a" on <html> */
[data-theme="tenant-a"] {
  --primary: 262 83% 58%;
  --secondary: 30 90% 92%;
  --radius: 1rem;
}

/* Tailwind v4 CSS-first theme mapping — replaces tailwind.config.ts for tokens */
@theme inline {
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));
  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-secondary: hsl(var(--secondary));
  --color-secondary-foreground: hsl(var(--secondary-foreground));
  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-border: hsl(var(--border));
  --color-ring: hsl(var(--ring));

  --radius-sm: calc(var(--radius) - 0.25rem);
  --radius-md: var(--radius);
  --radius-lg: calc(var(--radius) + 0.25rem);

  --shadow-sm: var(--shadow-sm);
  --shadow-md: var(--shadow-md);
  --shadow-lg: var(--shadow-lg);

  --spacing: var(--spacing-unit);
}
```
`@theme inline` is the Tailwind v4 mechanism that turns these CSS variables into actual utility classes (`bg-primary`, `text-foreground`, `rounded-md`, `shadow-md`, etc.) — no `tailwind.config.ts` needed for this layer. Keep a `tailwind.config.ts` only if you later need plugins or non-token customization; spartan's `init` step may already generate a minimal one for `content` globs.

### 1.6 — Lucide icons usage (standalone, per component)

```ts
import { LucideAngularModule, Home, Settings } from 'lucide-angular';

@Component({
  selector: 'app-example',
  imports: [LucideAngularModule],
  template: `<lucide-icon [img]="Home" class="w-5 h-5 text-primary" />`,
})
export class ExampleComponent {
  protected readonly Home = Home;
}
```

---

**Checkpoint**
1. `ng serve` — app boots, `bg-primary text-primary-foreground rounded-md shadow-sm` renders themed.
2. Toggle `<html data-theme="tenant-a">` in devtools — primary color and radius change instantly, no rebuild.
3. Toggle `.dark` class on `<html>` — background/foreground flip.
4. Generate one spartan Helm component to confirm the pipe-through: `npx nx g @spartan-ng/cli:ui button` (or `ng g @spartan-ng/cli:ui button`) — it should land in your codebase already using these tokens.

This confirms the token pipeline works end-to-end, and that spartan's generated components inherit it automatically, before real components are built on top.

---

## Step 2: Base Component Library + Folder Conventions

**Why generate components instead of hand-rolling**
spartan-ng's `ui` schematic copies pre-built, accessible Helm components (styled layer) into your codebase — you own the file, edit freely, and it already consumes the tokens from Step 1. Faster start than hand-building button/input/card, and stays consistent with spartan's brain (behavior) layer underneath.

**Why lock folder conventions now**
Once Note/Scribble/Chat/Document modules start getting built, a consistent structure keeps each feature self-contained (matches the backend's module-first approach) instead of scattering related files by type.

---

### 2.1 — Generate base components

```bash
npx nx g @spartan-ng/cli:ui button
npx nx g @spartan-ng/cli:ui input
npx nx g @spartan-ng/cli:ui card
npx nx g @spartan-ng/cli:ui dialog
npx nx g @spartan-ng/cli:ui label
```
> Non-Nx projects: drop `npx nx` → `ng g @spartan-ng/cli:ui button`, etc.

These land under `src/app/shared/ui/` (or similar, per your Angular CLI/Nx config) — each is a small standalone component you can open and edit directly.

### 2.2 — Recommended folder structure

```
src/app/
 ├─ shared/
 │   ├─ ui/              → generated spartan Helm components (button, input, card, dialog...)
 │   ├─ icons/            → lucide icon re-exports, if you centralize them
 │   └─ utils/            → pure helper functions, pipes, directives used app-wide
 ├─ core/
 │   ├─ services/          → app-wide singletons (auth, api client, theme service)
 │   └─ models/            → shared TypeScript interfaces/types
 ├─ features/
 │   ├─ workspace/         → one folder per feature module (matches backend modules)
 │   ├─ folder/
 │   ├─ note/
 │   ├─ scribble/
 │   ├─ chat/
 │   └─ document/
 └─ app.config.ts, app.routes.ts
```

**Convention inside each `features/<name>/` folder:**
```
features/note/
 ├─ note.routes.ts        → lazy-loaded route definitions for this feature
 ├─ data-access/           → signals-based store + API service for this feature
 ├─ ui/                    → feature-specific components (not shared elsewhere)
 └─ note.component.ts      → optional top-level container component
```
This mirrors the backend's module-first build order — each feature folder is a complete vertical slice, easy to build/test/delete independently.

### 2.3 — Example: using a generated Button in a feature component

```ts
import { Component } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-note-toolbar',
  imports: [...HlmButtonImports],
  template: `<button hlmBtn variant="default">New Note</button>`,
})
export class NoteToolbarComponent {}
```
Each Helm component exports an `*Imports` array (spartan's convention) — spread it into your component's `imports`, no manual wiring needed.

---

**Checkpoint**
1. Drop a generated `<button hlmBtn>` into `app.component.html` — should render themed (uses `--primary` token from Step 1 automatically).
2. Create the `features/` skeleton folders (empty route files are fine for now).
3. Confirm `ng build` still succeeds with the new structure in place.

---

*Next step: Workspace feature module on the frontend — list/create/rename Workspaces, wired to the backend's `/api/workspaces` endpoints from the backend guide, using a signals-based data-access store.*

---

## Step 3: Core Layer

Foundation every feature module depends on. Build once, here, before touching Workspace.

---

### 3.1. Install dependencies

```bash
npm install @ngrx/signals @ngrx/operators
```

---

### 3.2. Environment config

```bash
ng generate environments
```
This scaffolds `src/environments/environment.ts` + `environment.development.ts` and wires `fileReplacements` into `angular.json` automatically for the `production` build configuration.

`src/environments/environment.ts` (default/fallback — used by `production` build unless replaced further)
```ts
export const environment = {
  apiUrl: 'https://api.studyapp.example.com/api',
};
```

`src/environments/environment.development.ts`
```ts
export const environment = {
  apiUrl: 'http://localhost:5031/api', // match your actual dotnet run port
};
```

`src/environments/environment.staging.ts` (create manually)
```ts
export const environment = {
  apiUrl: 'https://staging-api.studyapp.example.com/api',
};
```

Add the staging configuration to `angular.json` under `projects.app-starter.architect.build.configurations`, mirroring the existing `production` entry:
```json
"staging": {
  "fileReplacements": [
    { "replace": "src/environments/environment.ts", "with": "src/environments/environment.staging.ts" }
  ]
}
```
Also add a matching `serve.configurations.staging` entry pointing at the `build` staging config, so `ng serve --configuration=staging` works too.

**Usage:** `ng serve` (dev, default) uses `environment.development.ts` automatically. `ng build --configuration=staging` swaps in staging. `ng build` (prod default) uses `environment.ts`.

---

### 3.3. `ApiResponse<T>` model

`src/app/core/models/api-response.model.ts`
```ts
export interface ApiResponse<T> {
  isSuccess: boolean;
  statusCode: number;
  data: T | null;
  message: string | null;
  errors: Record<string, string[]> | null;
}
```

---

### 3.4. Generic `ApiService`

Wraps `HttpClient`, prefixes every call with `environment.apiUrl`, unwraps the envelope, and normalizes failures (both `isSuccess: false` responses and transport-level HTTP errors) into a single `Error` type so every store's `catchError`/`tapResponse` handles one shape.

`src/app/core/services/api.service.ts`
```ts
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string>): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params })
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  delete<T>(path: string): Observable<T> {
    return this.http
      .delete<ApiResponse<T>>(`${this.baseUrl}${path}`)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  // multipart form-data upload — Document module needs this, distinct from the JSON methods above
  postForm<T>(path: string, formData: FormData): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${path}`, formData)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  private unwrap<T>(response: ApiResponse<T>): T {
    if (!response.isSuccess) {
      throw new Error(response.message ?? 'Request failed');
    }
    return response.data as T;
  }

  private handleError(error: HttpErrorResponse) {
    // backend validation/error responses still arrive as ApiResponse<T> in the body even on non-2xx status
    const body = error.error as ApiResponse<unknown> | undefined;
    const message = body?.message ?? error.message ?? 'Unexpected network error';
    return throwError(() => new Error(message));
  }
}
```

**Register `HttpClient`** — `src/app/app.config.ts`:
```ts
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    // ...existing providers
    provideHttpClient(),
  ],
};
```

---

### 3.5. Scope model

`src/app/core/models/scope.model.ts`
```ts
export type ScopeType = 'Workspace' | 'Folder';

export interface Scope {
  scopeId: string;
  scopeType: ScopeType;
}
```

Small helper for building query params consistently (every scoped `GET` endpoint needs `scopeId`/`scopeType`):
```ts
export function scopeToParams(scope: Scope): Record<string, string> {
  return { scopeId: scope.scopeId, scopeType: scope.scopeType };
}
```

---

### 3.6. `ActiveScopeStore`

Holds the currently selected Workspace or Folder — the single source of truth every open submodule (Notes/Scribbles/Chat/Documents) reads from.

`src/app/core/stores/active-scope.store.ts`
```ts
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
```

**Usage anywhere a submodule needs the current scope:**
```ts
export class NoteListComponent {
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly noteStore = inject(NoteStore);

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) this.noteStore.loadByScope(scope);
    });
  }
}
```
The `effect()` here is what makes scoping automatic — when the sidebar changes the active Workspace/Folder, every mounted submodule re-fetches on its own, with zero manual "refresh" calls wired between components.

---

### 3.7. Folder structure after this step

```
src/app/
 ├─ core/
 │   ├─ models/
 │   │   ├─ api-response.model.ts
 │   │   └─ scope.model.ts
 │   ├─ services/
 │   │   └─ api.service.ts
 │   └─ stores/
 │       └─ active-scope.store.ts
 └─ (features/ — built next, starting with Workspace)
```

---

**Checkpoint**
1. `ng build` succeeds with no errors — confirms `@ngrx/signals` is wired correctly and environment files resolve.
2. Temporarily inject `ApiService` into `AppComponent` and call `.get('/workspaces')` in `ngOnInit` (throwaway test, remove after) — confirms the envelope unwraps correctly against your running backend, and the dev environment's `apiUrl` points at the right port.
3. Confirm `ng serve --configuration=staging` builds without error (even though there's no real staging backend yet) — proves the file-replacement wiring is correct before it's needed for real.

---

---

## Step 4: Workspace Feature Module

**Why first:** simplest module (no scope param, no recursion) — proves the full pattern (model → service → store → UI → routes) end-to-end before Folder adds recursion on top of it.

---

### 4.1 — Model

`src/app/features/workspace/data-access/workspace.model.ts`
```ts
export interface Workspace {
  id: string;
  name: string;
  createdAt: string;
}

export interface CreateWorkspaceRequest {
  name: string;
}

export interface UpdateWorkspaceRequest {
  name: string;
}
```

---

### 4.2 — Service

`src/app/features/workspace/data-access/workspace.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { CreateWorkspaceRequest, UpdateWorkspaceRequest, Workspace } from './workspace.model';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly api = inject(ApiService);
  private readonly base = '/workspaces';

  getAll() {
    return this.api.get<Workspace[]>(this.base);
  }

  getById(id: string) {
    return this.api.get<Workspace>(`${this.base}/${id}`);
  }

  create(request: CreateWorkspaceRequest) {
    return this.api.post<Workspace>(this.base, request);
  }

  update(id: string, request: UpdateWorkspaceRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
```

---

### 4.3 — Store

`src/app/features/workspace/data-access/workspace.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { WorkspaceService } from './workspace.service';
import { CreateWorkspaceRequest, UpdateWorkspaceRequest, Workspace } from './workspace.model';

interface WorkspaceState {
  workspaces: Workspace[];
  loading: boolean;
  error: string | null;
}

const initialState: WorkspaceState = { workspaces: [], loading: false, error: null };

export const WorkspaceStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(WorkspaceService)) => ({
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() => service.getAll().pipe(
          tapResponse({
            next: workspaces => patchState(store, { workspaces, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    create: rxMethod<CreateWorkspaceRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: workspace => patchState(store, { workspaces: [workspace, ...store.workspaces()] }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    rename: rxMethod<{ id: string; name: string }>(
      pipe(
        switchMap(({ id, name }) => service.update(id, { name }).pipe(
          tapResponse({
            next: () => patchState(store, {
              workspaces: store.workspaces().map(w => w.id === id ? { ...w, name } : w),
            }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, {
              workspaces: store.workspaces().filter(w => w.id !== id),
            }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
```
`create`/`rename`/`remove` use `exhaustMap`/`switchMap` directly on the service call (no separate `.subscribe()` in components) — the store is the only place HTTP results get applied to state, keeping components purely presentational.

---

### 4.4 — UI: list component

`src/app/features/workspace/ui/workspace-list.component.ts`
```ts
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2, Pencil } from 'lucide-angular';
import { WorkspaceStore } from '../data-access/workspace.store';

@Component({
  selector: 'app-workspace-list',
  standalone: true,
  imports: [RouterLink, ...HlmButtonImports, LucideAngularModule],
  template: `
    <div class="p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h1 class="text-lg font-semibold text-foreground">Workspaces</h1>
        <button hlmBtn (click)="createDraft()">
          <lucide-icon [img]="Plus" class="w-4 h-4 mr-1" />
          New Workspace
        </button>
      </div>

      @if (store.loading()) {
        <p class="text-muted-foreground text-sm">Loading…</p>
      }

      @if (store.error()) {
        <p class="text-sm text-red-600">{{ store.error() }}</p>
      }

      <ul class="space-y-2">
        @for (workspace of store.workspaces(); track workspace.id) {
          <li class="flex items-center justify-between rounded-md border border-border bg-card p-3">
            <a [routerLink]="[workspace.id]" class="text-card-foreground hover:underline">
              {{ workspace.name }}
            </a>
            <div class="flex gap-2">
              <button hlmBtn variant="ghost" size="icon" (click)="rename(workspace.id, workspace.name)">
                <lucide-icon [img]="Pencil" class="w-4 h-4" />
              </button>
              <button hlmBtn variant="ghost" size="icon" (click)="store.remove(workspace.id)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
          </li>
        }
      </ul>
    </div>
  `,
})
export class WorkspaceListComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;
  protected readonly Pencil = Pencil;

  ngOnInit() {
    this.store.load();
  }

  createDraft() {
    const name = prompt('Workspace name'); // placeholder — swap for a real hlmDialog form later
    if (name) this.store.create({ name });
  }

  rename(id: string, currentName: string) {
    const name = prompt('Rename workspace', currentName);
    if (name && name !== currentName) this.store.rename({ id, name });
  }
}
```
> The `prompt()` calls are placeholders to get the module working end-to-end quickly — swap for a proper spartan `hlmDialog` form component once the base flow is confirmed working against the backend.

---

### 4.5 — Routes

`src/app/features/workspace/workspace.routes.ts`
```ts
import { Routes } from '@angular/router';

export const workspaceRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/workspace-list.component').then(m => m.WorkspaceListComponent),
  },
];
```

Wire into the app's top-level routes — `src/app/app.routes.ts`:
```ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'workspaces',
    loadChildren: () => import('./features/workspace/workspace.routes').then(m => m.workspaceRoutes),
  },
  { path: '', redirectTo: 'workspaces', pathMatch: 'full' },
];
```

---

### 4.6 — Checkpoint

1. `ng serve`, navigate to `/workspaces`.
2. Click "New Workspace", enter a name — confirm it appears in the list (proves `create` → store → UI reactivity).
3. Rename and delete — confirm both reflect immediately without a manual page refresh.
4. Open Network tab — confirm each request hits `{apiUrl}/workspaces` and the response is the unwrapped `ApiResponse<T>` shape from Step 8.8 on the backend.

This is the reference pattern every remaining feature (Folder, Note, Document, Scribble, Chat) repeats — same five files, same shape, scope param added where relevant.

---

*Next: Folder feature module — same pattern, plus the recursive tree UI and the `workspaceId`/`parentFolderId` nesting.*


---

## Step 5: Folder Feature Module — Recursive Tree

**What's new vs Workspace:** Folder needs a `workspaceId` + optional `parentFolderId`, and the UI itself is recursive (a folder's children are rendered by the same component rendering the folder). Also the first module to write into `ActiveScopeStore` — clicking a folder makes it the active scope for Note/Document/Scribble/Chat.

---

### 5.1 — Model

`src/app/features/folder/data-access/folder.model.ts`
```ts
export interface Folder {
  id: string;
  workspaceId: string;
  parentFolderId: string | null;
  name: string;
  createdAt: string;
}

export interface CreateFolderRequest {
  workspaceId: string;
  parentFolderId: string | null;
  name: string;
}

export interface UpdateFolderRequest {
  name: string;
}
```

---

### 5.2 — Service

`src/app/features/folder/data-access/folder.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { CreateFolderRequest, Folder, UpdateFolderRequest } from './folder.model';

@Injectable({ providedIn: 'root' })
export class FolderService {
  private readonly api = inject(ApiService);
  private readonly base = '/folders';

  getChildren(workspaceId: string, parentFolderId: string | null) {
    const params: Record<string, string> = { workspaceId };
    if (parentFolderId) params['parentFolderId'] = parentFolderId;
    return this.api.get<Folder[]>(this.base, params);
  }

  getById(id: string) {
    return this.api.get<Folder>(`${this.base}/${id}`);
  }

  create(request: CreateFolderRequest) {
    return this.api.post<Folder>(this.base, request);
  }

  update(id: string, request: UpdateFolderRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
```

---

### 5.3 — Store

Children are cached per parent — key format `"{workspaceId}:{parentFolderId ?? 'root'}"` — so expanding a node elsewhere in the tree doesn't refetch siblings already loaded.

`src/app/features/folder/data-access/folder.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { FolderService } from './folder.service';
import { CreateFolderRequest, Folder, UpdateFolderRequest } from './folder.model';

interface FolderState {
  childrenByKey: Record<string, Folder[]>;
  loadingKeys: Record<string, boolean>;
  error: string | null;
}

const initialState: FolderState = { childrenByKey: {}, loadingKeys: {}, error: null };

function keyFor(workspaceId: string, parentFolderId: string | null) {
  return `${workspaceId}:${parentFolderId ?? 'root'}`;
}

export const FolderStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(FolderService)) => ({
    loadChildren: rxMethod<{ workspaceId: string; parentFolderId: string | null }>(
      pipe(
        switchMap(({ workspaceId, parentFolderId }) => {
          const key = keyFor(workspaceId, parentFolderId);
          patchState(store, { loadingKeys: { ...store.loadingKeys(), [key]: true } });
          return service.getChildren(workspaceId, parentFolderId).pipe(
            tapResponse({
              next: children => patchState(store, {
                childrenByKey: { ...store.childrenByKey(), [key]: children },
                loadingKeys: { ...store.loadingKeys(), [key]: false },
              }),
              error: (err: Error) => patchState(store, { error: err.message }),
            })
          );
        })
      )
    ),

    create: rxMethod<CreateFolderRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: folder => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const existing = store.childrenByKey()[key] ?? [];
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: [...existing, folder] } });
            },
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    rename: rxMethod<{ folder: Folder; name: string }>(
      pipe(
        switchMap(({ folder, name }) => service.update(folder.id, { name }).pipe(
          tapResponse({
            next: () => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const updated = (store.childrenByKey()[key] ?? []).map(f =>
                f.id === folder.id ? { ...f, name } : f
              );
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: updated } });
            },
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<Folder>(
      pipe(
        switchMap(folder => service.delete(folder.id).pipe(
          tapResponse({
            next: () => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const remaining = (store.childrenByKey()[key] ?? []).filter(f => f.id !== folder.id);
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: remaining } });
            },
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    childrenFor(workspaceId: string, parentFolderId: string | null) {
      return store.childrenByKey()[keyFor(workspaceId, parentFolderId)] ?? [];
    },

    isLoading(workspaceId: string, parentFolderId: string | null) {
      return store.loadingKeys()[keyFor(workspaceId, parentFolderId)] ?? false;
    },
  }))
);
```

---

### 5.4 — UI: recursive tree node

Each node renders one Folder row, and — when expanded — renders its own children using the **same component**, which is what makes the tree recursive without depth limits.

`src/app/features/folder/ui/folder-node.component.ts`
```ts
import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideAngularModule, ChevronRight, ChevronDown, Folder as FolderIcon, Plus, Trash2 } from 'lucide-angular';
import { FolderStore } from '../data-access/folder.store';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';
import { Folder } from '../data-access/folder.model';

@Component({
  selector: 'app-folder-node',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div>
      <div class="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-muted group">
        <button (click)="toggle()" class="p-0.5">
          <lucide-icon [img]="expanded() ? ChevronDown : ChevronRight" class="w-4 h-4 text-muted-foreground" />
        </button>
        <lucide-icon [img]="FolderIcon" class="w-4 h-4 text-primary" />
        <button (click)="select()" class="flex-1 text-left text-sm text-foreground truncate">
          {{ folder().name }}
        </button>
        <button (click)="addChild()" class="opacity-0 group-hover:opacity-100 p-0.5">
          <lucide-icon [img]="Plus" class="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button (click)="remove()" class="opacity-0 group-hover:opacity-100 p-0.5">
          <lucide-icon [img]="Trash2" class="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      @if (expanded()) {
        <div class="ml-5 border-l border-border pl-2">
          @for (child of children(); track child.id) {
            <app-folder-node [folder]="child" />
          } @empty {
            <p class="text-xs text-muted-foreground py-1">Empty</p>
          }
        </div>
      }
    </div>
  `,
})
export class FolderNodeComponent {
  readonly folder = input.required<Folder>();

  protected readonly store = inject(FolderStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly expanded = signal(false);
  protected readonly children = computed(() =>
    this.store.childrenFor(this.folder().workspaceId, this.folder().id)
  );

  protected readonly ChevronRight = ChevronRight;
  protected readonly ChevronDown = ChevronDown;
  protected readonly FolderIcon = FolderIcon;
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  toggle() {
    const next = !this.expanded();
    this.expanded.set(next);
    if (next) {
      this.store.loadChildren({ workspaceId: this.folder().workspaceId, parentFolderId: this.folder().id });
    }
  }

  select() {
    this.activeScope.setScope(
      { scopeId: this.folder().id, scopeType: 'Folder' },
      this.folder().name
    );
  }

  addChild() {
    const name = prompt('New folder name');
    if (name) {
      this.store.create({ workspaceId: this.folder().workspaceId, parentFolderId: this.folder().id, name });
      this.expanded.set(true);
    }
  }

  remove() {
    if (confirm(`Delete "${this.folder().name}" and everything inside it?`)) {
      this.store.remove(this.folder());
    }
  }
}
```
> `selector: 'app-folder-node'` used inside its own template is what makes this recursive — Angular standalone components can self-reference as long as they're in their own `imports` array (add `FolderNodeComponent` to `imports` — omitted above for brevity, but required; see checkpoint note).

---

### 5.5 — UI: tree root (per Workspace)

`src/app/features/folder/ui/folder-tree.component.ts`
```ts
import { Component, OnInit, inject, input, computed } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FolderStore } from '../data-access/folder.store';
import { FolderNodeComponent } from './folder-node.component';

@Component({
  selector: 'app-folder-tree',
  standalone: true,
  imports: [FolderNodeComponent, ...HlmButtonImports],
  template: `
    <div class="space-y-1">
      <div class="flex items-center justify-between px-1">
        <span class="text-xs font-medium text-muted-foreground uppercase">Folders</span>
        <button hlmBtn variant="ghost" size="sm" (click)="addRootFolder()">+ New</button>
      </div>
      @for (folder of rootFolders(); track folder.id) {
        <app-folder-node [folder]="folder" />
      }
    </div>
  `,
})
export class FolderTreeComponent implements OnInit {
  readonly workspaceId = input.required<string>();

  protected readonly store = inject(FolderStore);
  protected readonly rootFolders = computed(() => this.store.childrenFor(this.workspaceId(), null));

  ngOnInit() {
    this.store.loadChildren({ workspaceId: this.workspaceId(), parentFolderId: null });
  }

  addRootFolder() {
    const name = prompt('New folder name');
    if (name) this.store.create({ workspaceId: this.workspaceId(), parentFolderId: null, name });
  }
}
```
**Important:** add `FolderNodeComponent` to its own `imports` array in `folder-node.component.ts` (self-import) — Angular standalone components require this explicitly for recursive template usage.

---

### 5.6 — Wiring into the Workspace detail view

`FolderTreeComponent` isn't routed on its own — it's meant to sit in the sidebar once a Workspace is opened. For now, drop it into a placeholder Workspace-detail route so it's testable before the full shell (Step 10) exists:

`src/app/features/workspace/ui/workspace-detail.component.ts`
```ts
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FolderTreeComponent } from '../../folder/ui/folder-tree.component';

@Component({
  selector: 'app-workspace-detail',
  standalone: true,
  imports: [FolderTreeComponent],
  template: `
    <div class="p-4">
      <app-folder-tree [workspaceId]="workspaceId" />
    </div>
  `,
})
export class WorkspaceDetailComponent {
  protected readonly workspaceId = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
}
```

Add the route — `workspace.routes.ts`:
```ts
export const workspaceRoutes: Routes = [
  { path: '', loadComponent: () => import('./ui/workspace-list.component').then(m => m.WorkspaceListComponent) },
  { path: ':id', loadComponent: () => import('./ui/workspace-detail.component').then(m => m.WorkspaceDetailComponent) },
];
```

---

### 5.7 — Checkpoint

1. From the Workspace list, click into a Workspace — should land on `/workspaces/{id}` showing an (initially empty) Folder tree.
2. Click "+ New" — create a root folder, confirm it appears.
3. Expand it, click its own "+" — create a nested child folder, confirm the tree recurses correctly (indented, own expand arrow).
4. Click a folder's name — check `ActiveScopeStore` updated (temporarily log `activeScope.scope()` somewhere, or wait for Step 6's Note module to prove it visually by reacting to the change).
5. Delete a folder with children — confirm it's removed from its parent's cached children list.

---

---

## Step 6: Note Feature Module — First Scope Consumer

**What's new:** this is the first module that actually *reacts* to `ActiveScopeStore` — proving the "submodules scoped to opened location" concept from the original architecture concept works end-to-end in the UI, not just in the data model.

---

### 6.1 — Model

`src/app/features/note/data-access/note.model.ts`
```ts
import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface Note {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateNoteRequest extends Scope {
  title: string;
  content: string;
}

export interface UpdateNoteRequest {
  title: string;
  content: string;
}
```

---

### 6.2 — Service

`src/app/features/note/data-access/note.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { CreateNoteRequest, Note, UpdateNoteRequest } from './note.model';

@Injectable({ providedIn: 'root' })
export class NoteService {
  private readonly api = inject(ApiService);
  private readonly base = '/notes';

  getByScope(scope: Scope) {
    return this.api.get<Note[]>(this.base, scopeToParams(scope));
  }

  getById(id: string) {
    return this.api.get<Note>(`${this.base}/${id}`);
  }

  create(request: CreateNoteRequest) {
    return this.api.post<Note>(this.base, request);
  }

  update(id: string, request: UpdateNoteRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
```

---

### 6.3 — Store

`src/app/features/note/data-access/note.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { NoteService } from './note.service';
import { Scope } from '../../../core/models/scope.model';
import { CreateNoteRequest, Note, UpdateNoteRequest } from './note.model';

interface NoteState {
  notes: Note[];
  loading: boolean;
  error: string | null;
}

const initialState: NoteState = { notes: [], loading: false, error: null };

export const NoteStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(NoteService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: notes => patchState(store, { notes, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    create: rxMethod<CreateNoteRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: note => patchState(store, { notes: [note, ...store.notes()] }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    update: rxMethod<{ id: string; request: UpdateNoteRequest }>(
      pipe(
        switchMap(({ id, request }) => service.update(id, request).pipe(
          tapResponse({
            next: () => patchState(store, {
              notes: store.notes().map(n =>
                n.id === id ? { ...n, ...request, updatedAt: new Date().toISOString() } : n
              ),
            }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, { notes: store.notes().filter(n => n.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
```

---

### 6.4 — UI: list + inline editor

Single component for simplicity at this stage — list on the left, selected note open for editing on the right. Split into separate list/editor components later if it grows.

`src/app/features/note/ui/note-panel.component.ts`
```ts
import { Component, effect, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { NoteStore } from '../data-access/note.store';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';
import { Note } from '../data-access/note.model';

@Component({
  selector: 'app-note-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <div class="flex h-full">
      <!-- list -->
      <div class="w-64 border-r border-border p-3 space-y-2 overflow-y-auto">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-muted-foreground uppercase">Notes</span>
          <button hlmBtn variant="ghost" size="icon" (click)="createDraft()">
            <lucide-icon [img]="Plus" class="w-4 h-4" />
          </button>
        </div>

        @if (noteStore.loading()) {
          <p class="text-xs text-muted-foreground">Loading…</p>
        }

        @for (note of noteStore.notes(); track note.id) {
          <button
            (click)="select(note)"
            class="w-full text-left rounded-md px-2 py-1.5 text-sm truncate"
            [class.bg-muted]="selected()?.id === note.id"
          >
            {{ note.title }}
          </button>
        }
      </div>

      <!-- editor -->
      <div class="flex-1 p-4">
        @if (selected(); as note) {
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <input
                [value]="note.title"
                (blur)="saveTitle($event, note)"
                class="text-lg font-semibold bg-transparent outline-none flex-1 text-foreground"
              />
              <button hlmBtn variant="ghost" size="icon" (click)="remove(note)">
                <lucide-icon [img]="Trash2" class="w-4 h-4" />
              </button>
            </div>
            <textarea
              [value]="note.content"
              (blur)="saveContent($event, note)"
              rows="16"
              class="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground"
            ></textarea>
          </div>
        } @else {
          <p class="text-muted-foreground text-sm">Select or create a note.</p>
        }
      </div>
    </div>
  `,
})
export class NotePanelComponent {
  protected readonly noteStore = inject(NoteStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Note | null>(null);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  constructor() {
    // this is the scoping concept in action: whenever the active Workspace/Folder changes,
    // the Note list reloads automatically — no manual wiring between Folder and Note components.
    effect(() => {
      const scope = this.activeScope.scope();
      this.selected.set(null);
      if (scope) this.noteStore.loadByScope(scope);
    });
  }

  createDraft() {
    const scope = this.activeScope.scope();
    if (!scope) return;
    const title = prompt('Note title') ?? 'Untitled';
    this.noteStore.create({ ...scope, title, content: '' });
  }

  select(note: Note) {
    this.selected.set(note);
  }

  saveTitle(event: Event, note: Note) {
    const title = (event.target as HTMLInputElement).value;
    if (title !== note.title) {
      this.noteStore.update({ id: note.id, request: { title, content: note.content } });
    }
  }

  saveContent(event: Event, note: Note) {
    const content = (event.target as HTMLTextAreaElement).value;
    if (content !== note.content) {
      this.noteStore.update({ id: note.id, request: { title: note.title, content } });
    }
  }

  remove(note: Note) {
    if (confirm(`Delete "${note.title}"?`)) {
      this.noteStore.remove(note.id);
      this.selected.set(null);
    }
  }
}
```
Save-on-blur keeps this simple for now (no debounced autosave yet) — title/content persist when you click away from the field.

---

### 6.5 — Wiring: drop into Workspace detail alongside the Folder tree

Update `workspace-detail.component.ts` from Step 5 to show both side by side — this also proves clicking between Workspace-level and Folder-level scope correctly reloads Notes each time:

```ts
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FolderTreeComponent } from '../../folder/ui/folder-tree.component';
import { NotePanelComponent } from '../../note/ui/note-panel.component';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';

@Component({
  selector: 'app-workspace-detail',
  standalone: true,
  imports: [FolderTreeComponent, NotePanelComponent],
  template: `
    <div class="flex h-[calc(100vh-4rem)]">
      <div class="w-64 border-r border-border overflow-y-auto p-2">
        <app-folder-tree [workspaceId]="workspaceId" />
      </div>
      <div class="flex-1">
        <app-note-panel />
      </div>
    </div>
  `,
})
export class WorkspaceDetailComponent {
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly workspaceId = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  constructor() {
    // default the active scope to the Workspace itself on load, until a Folder is clicked
    this.activeScope.setScope({ scopeId: this.workspaceId, scopeType: 'Workspace' }, 'Workspace');
  }
}
```

---

### 6.6 — Checkpoint

1. Open a Workspace — Notes panel should immediately load Workspace-scoped notes (via the constructor's default scope).
2. Create a Note — confirm it appears in the list without a manual refresh.
3. Click a Folder in the tree — Notes panel should **clear and reload** to that Folder's notes (proves the `effect()` reactivity chain: Folder click → `ActiveScopeStore` → Note panel's `effect` → `loadByScope`).
4. Edit a note's title/content, click away — confirm the change persists (reload the page, still there).
5. Create a Note while a Folder is active, then switch back to the Workspace root — confirm that Note does **not** appear at the Workspace level (proves scope isolation is respected in the UI, matching the backend's isolation rule).

This confirms the full "opened location" scoping concept works, end to end, exactly as described in the original architecture discussion.

---

---

## Step 7: Document Feature Module — File Upload

**What's new:** first module using `multipart/form-data` instead of JSON — `ApiService.postForm` from Step 3 exists specifically for this.

**Known backend gap, flagged here rather than silently worked around:** the backend's `DocumentsController` (Step 6 of the backend guide) only has `upload`, `getByScope`, and `delete` — there's no `GET /api/documents/{id}/content` endpoint to actually download/view a file's contents yet. This module lists and deletes Documents correctly, but "open/download" is stubbed with a note — add that backend endpoint before wiring real download behavior.

---

### 7.1 — Model

`src/app/features/document/data-access/document.model.ts`
```ts
import { ScopeType } from '../../../core/models/scope.model';

export interface Document {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  filename: string;
  createdAt: string;
}
```

---

### 7.2 — Service

`src/app/features/document/data-access/document.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { Document } from './document.model';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly api = inject(ApiService);
  private readonly base = '/documents';

  getByScope(scope: Scope) {
    return this.api.get<Document[]>(this.base, scopeToParams(scope));
  }

  upload(scope: Scope, file: File) {
    const formData = new FormData();
    formData.append('scopeId', scope.scopeId);
    formData.append('scopeType', scope.scopeType);
    formData.append('file', file);
    return this.api.postForm<Document>(`${this.base}/upload`, formData);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
```

---

### 7.3 — Store

`src/app/features/document/data-access/document.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { DocumentService } from './document.service';
import { Scope } from '../../../core/models/scope.model';
import { Document } from './document.model';

interface DocumentState {
  documents: Document[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
}

const initialState: DocumentState = { documents: [], loading: false, uploading: false, error: null };

export const DocumentStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(DocumentService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: documents => patchState(store, { documents, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    upload: rxMethod<{ scope: Scope; file: File }>(
      pipe(
        tap(() => patchState(store, { uploading: true, error: null })),
        exhaustMap(({ scope, file }) => service.upload(scope, file).pipe(
          tapResponse({
            next: document => patchState(store, {
              documents: [document, ...store.documents()],
              uploading: false,
            }),
            error: (err: Error) => patchState(store, { error: err.message, uploading: false }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, { documents: store.documents().filter(d => d.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
```

---

### 7.4 — UI

`src/app/features/document/ui/document-panel.component.ts`
```ts
import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Upload, FileText, Trash2 } from 'lucide-angular';
import { DocumentStore } from '../data-access/document.store';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';

@Component({
  selector: 'app-document-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <div class="p-4 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs font-medium text-muted-foreground uppercase">Documents</span>
        <button hlmBtn size="sm" (click)="fileInput().nativeElement.click()" [disabled]="store.uploading()">
          <lucide-icon [img]="Upload" class="w-4 h-4 mr-1" />
          {{ store.uploading() ? 'Uploading…' : 'Upload' }}
        </button>
        <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" />
      </div>

      @if (store.error()) {
        <p class="text-sm text-red-600">{{ store.error() }}</p>
      }

      <ul class="space-y-1">
        @for (doc of store.documents(); track doc.id) {
          <li class="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2">
            <div class="flex items-center gap-2 min-w-0">
              <lucide-icon [img]="FileText" class="w-4 h-4 text-muted-foreground shrink-0" />
              <span class="text-sm text-card-foreground truncate">{{ doc.filename }}</span>
            </div>
            <button hlmBtn variant="ghost" size="icon" (click)="store.remove(doc.id)">
              <lucide-icon [img]="Trash2" class="w-4 h-4" />
            </button>
          </li>
        } @empty {
          <p class="text-xs text-muted-foreground">No documents in this scope yet.</p>
        }
      </ul>
    </div>
  `,
})
export class DocumentPanelComponent {
  protected readonly store = inject(DocumentStore);
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly Upload = Upload;
  protected readonly FileText = FileText;
  protected readonly Trash2 = Trash2;

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) this.store.loadByScope(scope);
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const scope = this.activeScope.scope();
    if (file && scope) {
      this.store.upload({ scope, file });
    }
    input.value = ''; // allow re-selecting the same file later
  }
}
```

---

### 7.5 — Wiring: add as a tab alongside Notes

For now, simplest option — a basic tab toggle inside `WorkspaceDetailComponent` (Step 6) so Notes and Documents don't have to share screen space permanently. This is a placeholder; Step 10's shell will replace it with a cleaner layout.

```ts
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { FolderTreeComponent } from '../../folder/ui/folder-tree.component';
import { NotePanelComponent } from '../../note/ui/note-panel.component';
import { DocumentPanelComponent } from '../../document/ui/document-panel.component';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';

type Tab = 'notes' | 'documents';

@Component({
  selector: 'app-workspace-detail',
  standalone: true,
  imports: [FolderTreeComponent, NotePanelComponent, DocumentPanelComponent, HlmButtonImports],
  template: `
    <div class="flex h-[calc(100vh-4rem)]">
      <div class="w-64 border-r border-border overflow-y-auto p-2">
        <app-folder-tree [workspaceId]="workspaceId" />
      </div>
      <div class="flex-1 flex flex-col">
        <div class="flex gap-2 border-b border-border p-2">
          <button hlmBtn [variant]="tab() === 'notes' ? 'default' : 'ghost'" size="sm" (click)="tab.set('notes')">Notes</button>
          <button hlmBtn [variant]="tab() === 'documents' ? 'default' : 'ghost'" size="sm" (click)="tab.set('documents')">Documents</button>
        </div>
        <div class="flex-1 overflow-y-auto">
          @if (tab() === 'notes') {
            <app-note-panel />
          } @else {
            <app-document-panel />
          }
        </div>
      </div>
    </div>
  `,
})
export class WorkspaceDetailComponent {
  private readonly activeScope = inject(ActiveScopeStore);
  protected readonly workspaceId = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  protected readonly tab = signal<Tab>('notes');

  constructor() {
    this.activeScope.setScope({ scopeId: this.workspaceId, scopeType: 'Workspace' }, 'Workspace');
  }
}
```

---

### 7.6 — Checkpoint

1. Upload a `.txt` file at the Workspace level — confirm it appears in the Documents list.
2. Switch to a Folder — Documents panel should clear and reload to that Folder's own documents (same isolation proof as Notes in Step 6).
3. Delete a document — confirm removal from the list.
4. Check backend logs — confirm the upload triggered `document.created` → extraction → embedding (same event pipeline from backend Step 6), same as Notes did.

**Backend follow-up needed before "open/view" is meaningful:** add `GET /api/documents/{id}/content` (streams the file back, `Content-Disposition` for filename) so a future "download" or "preview" button has something real to call.

---

---

## Step 8: Scribble Feature Module — Excalidraw Integration

**The plan, recapped from earlier discussion:** Excalidraw is React-only, no Angular port exists. Solution — build a small separate React bundle that wraps Excalidraw as a native **Custom Element** (`<excalidraw-widget>`), so Angular just uses it as a plain HTML tag. Angular never needs to know React is underneath.

---

### 8.1 — The wrapper bundle (separate small project, sibling to the Angular app)

```bash
# from your workspace root, alongside the Angular project folder
npm create vite@latest excalidraw-widget -- --template react-ts
cd excalidraw-widget
npm install @excalidraw/excalidraw
```

`excalidraw-widget/src/ExcalidrawElement.tsx`
```tsx
import { createRoot, Root } from 'react-dom/client';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

class ExcalidrawElement extends HTMLElement {
  private root: Root | null = null;
  private currentScene: string = '{}';

  static get observedAttributes() {
    return ['scene'];
  }

  connectedCallback() {
    const mountPoint = document.createElement('div');
    mountPoint.style.height = '100%';
    mountPoint.style.width = '100%';
    this.appendChild(mountPoint);

    this.currentScene = this.getAttribute('scene') ?? '{}';
    this.root = createRoot(mountPoint);
    this.render();
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'scene' && newValue !== this.currentScene) {
      this.currentScene = newValue;
      this.render();
    }
  }

  disconnectedCallback() {
    this.root?.unmount();
  }

  private render() {
    let initialData = {};
    try {
      initialData = JSON.parse(this.currentScene);
    } catch {
      initialData = {};
    }

    this.root?.render(
      <Excalidraw
        initialData={initialData}
        onChange={(elements, appState) => {
          // debounced upstream by the Angular wrapper component — this fires on every stroke
          const scene = JSON.stringify({ elements, appState: { viewBackgroundColor: appState.viewBackgroundColor } });
          this.dispatchEvent(new CustomEvent('scenechange', { detail: scene, bubbles: true, composed: true }));
        }}
      />
    );
  }
}

customElements.define('excalidraw-widget', ExcalidrawElement);
```

`excalidraw-widget/src/main.tsx` — just the entry point that imports the element definition:
```tsx
import './ExcalidrawElement';
```

**Build as a single bundled script** — `vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/main.tsx',
      name: 'ExcalidrawWidget',
      fileName: () => 'excalidraw-widget.js',
      formats: ['iife'], // single self-executing script, no module loader needed
    },
  },
});
```

```bash
npm run build
```
Output: `excalidraw-widget/dist/excalidraw-widget.js` (and its CSS, bundled by Vite alongside).

---

### 8.2 — Load the bundle into the Angular app

Copy the built file into Angular's `public/` (or `src/assets/`) folder — either manually per build, or scripted:
```bash
cp excalidraw-widget/dist/excalidraw-widget.js app-starter/public/excalidraw-widget.js
```

Reference it in `angular.json` under the project's `build.options.scripts`:
```json
"scripts": ["public/excalidraw-widget.js"]
```
This makes `customElements.define('excalidraw-widget', ...)` run once at app startup — the tag `<excalidraw-widget>` is then usable anywhere in Angular templates.

**Tell Angular to allow the unknown element** — any component using it needs `CUSTOM_ELEMENTS_SCHEMA`:
```ts
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  // ...
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
```

---

### 8.3 — Model

`src/app/features/scribble/data-access/scribble.model.ts`
```ts
import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface Scribble {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  canvasData: string; // raw Excalidraw scene JSON, stored as-is — matches backend §5
  extractedText: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateScribbleRequest extends Scope {
  title: string;
  canvasData: string;
}

export interface UpdateScribbleRequest {
  title: string;
  canvasData: string;
}
```

---

### 8.4 — Service

`src/app/features/scribble/data-access/scribble.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { CreateScribbleRequest, Scribble, UpdateScribbleRequest } from './scribble.model';

@Injectable({ providedIn: 'root' })
export class ScribbleService {
  private readonly api = inject(ApiService);
  private readonly base = '/scribbles';

  getByScope(scope: Scope) {
    return this.api.get<Scribble[]>(this.base, scopeToParams(scope));
  }

  create(request: CreateScribbleRequest) {
    return this.api.post<Scribble>(this.base, request);
  }

  update(id: string, request: UpdateScribbleRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
```

---

### 8.5 — Store

Same shape as Note/Document — list scoped, CRUD methods patch local state.

`src/app/features/scribble/data-access/scribble.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { ScribbleService } from './scribble.service';
import { Scope } from '../../../core/models/scope.model';
import { CreateScribbleRequest, Scribble, UpdateScribbleRequest } from './scribble.model';

interface ScribbleState {
  scribbles: Scribble[];
  loading: boolean;
  error: string | null;
}

const initialState: ScribbleState = { scribbles: [], loading: false, error: null };

export const ScribbleStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(ScribbleService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: scribbles => patchState(store, { scribbles, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    create: rxMethod<CreateScribbleRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: scribble => patchState(store, { scribbles: [scribble, ...store.scribbles()] }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    updateCanvas: rxMethod<{ id: string; title: string; canvasData: string }>(
      pipe(
        switchMap(({ id, title, canvasData }) => service.update(id, { title, canvasData }).pipe(
          tapResponse({
            next: () => patchState(store, {
              scribbles: store.scribbles().map(s =>
                s.id === id ? { ...s, title, canvasData, updatedAt: new Date().toISOString() } : s
              ),
            }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, { scribbles: store.scribbles().filter(s => s.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
```

---

### 8.6 — UI

Debounces `scenechange` events (they fire on every single stroke) before saving — matches the "save-on-pause" pattern, avoiding a network call per pixel drawn.

`src/app/features/scribble/ui/scribble-panel.component.ts`
```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, signal } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { ScribbleStore } from '../data-access/scribble.store';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';
import { Scribble } from '../data-access/scribble.model';

@Component({
  selector: 'app-scribble-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // required — <excalidraw-widget> is not a known Angular element
  template: `
    <div class="flex h-full">
      <div class="w-64 border-r border-border p-3 space-y-2 overflow-y-auto">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-muted-foreground uppercase">Scribbles</span>
          <button hlmBtn variant="ghost" size="icon" (click)="createDraft()">
            <lucide-icon [img]="Plus" class="w-4 h-4" />
          </button>
        </div>
        @for (scribble of store.scribbles(); track scribble.id) {
          <button
            (click)="select(scribble)"
            class="w-full text-left rounded-md px-2 py-1.5 text-sm truncate"
            [class.bg-muted]="selected()?.id === scribble.id"
          >
            {{ scribble.title }}
          </button>
        }
      </div>

      <div class="flex-1 relative">
        @if (selected(); as scribble) {
          <div class="absolute top-2 right-2 z-10">
            <button hlmBtn variant="ghost" size="icon" (click)="remove(scribble)">
              <lucide-icon [img]="Trash2" class="w-4 h-4" />
            </button>
          </div>
          <excalidraw-widget
            [attr.scene]="scribble.canvasData"
            (scenechange)="onSceneChange($event, scribble)"
            style="display:block; height:100%; width:100%;"
          ></excalidraw-widget>
        } @else {
          <p class="p-4 text-muted-foreground text-sm">Select or create a scribble.</p>
        }
      </div>
    </div>
  `,
})
export class ScribblePanelComponent {
  protected readonly store = inject(ScribbleStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly selected = signal<Scribble | null>(null);
  protected readonly Plus = Plus;
  protected readonly Trash2 = Trash2;

  private readonly sceneChanges$ = new Subject<{ id: string; title: string; canvasData: string }>();

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      this.selected.set(null);
      if (scope) this.store.loadByScope(scope);
    });

    // debounce autosave — Excalidraw fires onChange on every stroke; only persist after a pause
    this.sceneChanges$
      .pipe(debounceTime(800), takeUntilDestroyed())
      .subscribe(payload => this.store.updateCanvas(payload));
  }

  createDraft() {
    const scope = this.activeScope.scope();
    if (!scope) return;
    const title = prompt('Scribble title') ?? 'Untitled';
    this.store.create({ ...scope, title, canvasData: '{}' });
  }

  select(scribble: Scribble) {
    this.selected.set(scribble);
  }

  onSceneChange(event: Event, scribble: Scribble) {
    const canvasData = (event as CustomEvent<string>).detail;
    this.sceneChanges$.next({ id: scribble.id, title: scribble.title, canvasData });
  }

  remove(scribble: Scribble) {
    if (confirm(`Delete "${scribble.title}"?`)) {
      this.store.remove(scribble.id);
      this.selected.set(null);
    }
  }
}
```

---

### 8.7 — Wiring: third tab

Extend `WorkspaceDetailComponent` (Step 7) with a third tab, same pattern:
```ts
type Tab = 'notes' | 'documents' | 'scribbles';
// add ScribblePanelComponent to imports, add a third tab button, add the @else-if branch
```

---

### 8.8 — Checkpoint

1. `ng serve` — confirm no console errors about `excalidraw-widget` being an unknown element (schema + script tag both wired correctly).
2. Create a Scribble, draw something — confirm strokes render.
3. Wait ~1s after drawing, check Network tab — confirm exactly one `PUT /api/scribbles/{id}` fires (debounce working), not one per stroke.
4. Reload the page, reselect the same Scribble — confirm the drawing persists (scene JSON round-trips correctly through `[attr.scene]`).
5. Check backend logs — confirm `scribble.updated` fired, and per backend Step 6's `TextExtractor`, `ExtractedText` stays `null` (no OCR yet) — expected, not a bug.

---

---

## Step 9: Chat Feature Module — Closing the Loop

**What's new:** the only module with a **latency-aware** loading state — LLM replies take real seconds (or longer on CPU-only local models), so the UI needs a "thinking" state, not just a generic spinner. Also the first module to surface `retrievedChunkIds` — the source-traceability data the backend has been carrying since Step 7.

---

### 9.1 — Model

`src/app/features/chat/data-access/chat.model.ts`
```ts
import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface ChatSession {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  retrievedChunkIds: string[];
  createdAt: string;
}

export interface CreateChatSessionRequest extends Scope {
  title: string;
}

export interface SendMessageRequest {
  content: string;
}
```

---

### 9.2 — Service

`src/app/features/chat/data-access/chat.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { CreateChatSessionRequest, ChatMessage, ChatSession, SendMessageRequest } from './chat.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly api = inject(ApiService);
  private readonly base = '/chat';

  createSession(request: CreateChatSessionRequest) {
    return this.api.post<ChatSession>(`${this.base}/sessions`, request);
  }

  getHistory(sessionId: string) {
    return this.api.get<ChatMessage[]>(`${this.base}/sessions/${sessionId}/messages`);
  }

  sendMessage(sessionId: string, request: SendMessageRequest) {
    return this.api.post<ChatMessage>(`${this.base}/sessions/${sessionId}/messages`, request);
  }
}
```
> Note: the backend's `ChatController` (Step 7) doesn't currently expose a "list sessions by scope" endpoint — only create/get-history/send-message. This module tracks sessions client-side per app run rather than persisting/reloading a session list. Flagged as a backend follow-up below, same as Document's missing content endpoint.

---

### 9.3 — Store

The `sending` flag specifically drives the "thinking" UI state — separate from `loading` (history fetch) since the two have very different durations.

`src/app/features/chat/data-access/chat.store.ts`
```ts
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { ChatService } from './chat.service';
import { ChatMessage, ChatSession, CreateChatSessionRequest } from './chat.model';

interface ChatState {
  session: ChatSession | null;
  messages: ChatMessage[];
  loadingHistory: boolean;
  sending: boolean;
  error: string | null;
}

const initialState: ChatState = {
  session: null,
  messages: [],
  loadingHistory: false,
  sending: false,
  error: null,
};

export const ChatStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(ChatService)) => ({
    startSession: rxMethod<CreateChatSessionRequest>(
      pipe(
        tap(() => patchState(store, { messages: [], error: null })),
        exhaustMap(request => service.createSession(request).pipe(
          tapResponse({
            next: session => patchState(store, { session }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    loadHistory: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { loadingHistory: true })),
        switchMap(sessionId => service.getHistory(sessionId).pipe(
          tapResponse({
            next: messages => patchState(store, { messages, loadingHistory: false }),
            error: (err: Error) => patchState(store, { error: err.message, loadingHistory: false }),
          })
        ))
      )
    ),

    sendMessage: rxMethod<string>(
      pipe(
        tap(content => {
          const session = store.session();
          if (!session) return;
          // optimistic append of the user's own message — don't wait for the round trip to show it
          const optimisticUserMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'user',
            content,
            retrievedChunkIds: [],
            createdAt: new Date().toISOString(),
          };
          patchState(store, { messages: [...store.messages(), optimisticUserMessage], sending: true, error: null });
        }),
        exhaustMap(content => {
          const session = store.session();
          if (!session) return [];
          return service.sendMessage(session.id, { content }).pipe(
            tapResponse({
              next: assistantMessage => patchState(store, {
                messages: [...store.messages(), assistantMessage],
                sending: false,
              }),
              error: (err: Error) => patchState(store, { error: err.message, sending: false }),
            })
          );
        })
      )
    ),
  }))
);
```
`exhaustMap` on `sendMessage` deliberately **ignores** new send attempts while one is already in flight — prevents double-sends if the "thinking" state's send button isn't disabled fast enough.

---

### 9.4 — UI

`src/app/features/chat/ui/chat-panel.component.ts`
```ts
import { Component, effect, inject, signal, ElementRef, viewChild, afterRenderEffect } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Send, FileText } from 'lucide-angular';
import { ChatStore } from '../data-access/chat.store';
import { ActiveScopeStore } from '../../../core/stores/active-scope.store';

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <div class="flex flex-col h-full">
      <div #scrollArea class="flex-1 overflow-y-auto p-4 space-y-3">
        @if (!store.session()) {
          <p class="text-muted-foreground text-sm">Starting chat…</p>
        }

        @for (message of store.messages(); track message.id) {
          <div
            class="max-w-[75%] rounded-md px-3 py-2 text-sm"
            [class]="message.role === 'user'
              ? 'ml-auto bg-primary text-primary-foreground'
              : 'mr-auto bg-muted text-foreground'"
          >
            <p class="whitespace-pre-wrap">{{ message.content }}</p>
            @if (message.retrievedChunkIds.length > 0) {
              <div class="flex items-center gap-1 mt-1 text-xs opacity-70">
                <lucide-icon [img]="FileText" class="w-3 h-3" />
                {{ message.retrievedChunkIds.length }} source(s) used
              </div>
            }
          </div>
        }

        @if (store.sending()) {
          <div class="mr-auto bg-muted text-muted-foreground rounded-md px-3 py-2 text-sm w-fit">
            Thinking…
          </div>
        }
      </div>

      <form (submit)="onSubmit($event)" class="flex gap-2 border-t border-border p-3">
        <input
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          placeholder="Ask something about this scope…"
          class="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
          [disabled]="store.sending() || !store.session()"
        />
        <button hlmBtn type="submit" [disabled]="store.sending() || !draft().trim() || !store.session()">
          <lucide-icon [img]="Send" class="w-4 h-4" />
        </button>
      </form>
    </div>
  `,
})
export class ChatPanelComponent {
  protected readonly store = inject(ChatStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly draft = signal('');
  protected readonly Send = Send;
  protected readonly FileText = FileText;

  private readonly scrollArea = viewChild<ElementRef<HTMLDivElement>>('scrollArea');

  constructor() {
    // new scope → fresh session. Backend has no "resume last session per scope" endpoint yet (see 9.2 note),
    // so switching scope always starts a new Chat session for now.
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) {
        this.store.startSession({ ...scope, title: `Chat — ${new Date().toLocaleString()}` });
      }
    });

    // auto-scroll to bottom whenever messages change
    afterRenderEffect(() => {
      const messages = this.store.messages();
      const el = this.scrollArea()?.nativeElement;
      if (el && messages.length > 0) el.scrollTop = el.scrollHeight;
    });
  }

  onSubmit(event: Event) {
    event.preventDefault();
    const content = this.draft().trim();
    if (!content) return;
    this.store.sendMessage(content);
    this.draft.set('');
  }
}
```

---

### 9.5 — Wiring: fourth and final tab

Extend `WorkspaceDetailComponent` once more:
```ts
type Tab = 'notes' | 'documents' | 'scribbles' | 'chat';
// add ChatPanelComponent to imports, add the fourth tab button, add the final @else-if branch
```

---

### 9.6 — Checkpoint — the full end-to-end proof

1. Create a Note with real content in a Folder (Step 6).
2. Switch to that Folder's Chat tab — a new session starts automatically.
3. Ask a question related to the Note's content.
4. Confirm: "Thinking…" appears while waiting, then the reply renders, referencing the Note's actual content (not a generic answer) — this is the full RAG loop from backend Step 7, now visible in the UI.
5. Confirm the reply shows "N source(s) used" — proves `retrievedChunkIds` made it all the way from backend → API envelope → store → template.
6. Switch to the parent Workspace — start a new chat there, ask the same question — should still retrieve the same Note (Workspace-level aggregation, per backend §7.2's scope resolver).

**Backend follow-ups worth doing before this feels fully "real" (not blockers, just gaps to close later):**
- `GET /api/chat/sessions?scopeId=&scopeType=` — list existing sessions per scope, so switching scope doesn't always start a brand-new session.
- `GET /api/documents/{id}/content` — from Step 7, still open.

---

---

## Step 10: App Shell & Navigation

**What this replaces:** the placeholder tab-switching logic duplicated inside `WorkspaceDetailComponent` across Steps 6–9, and the two-route setup (`/workspaces`, `/workspaces/:id`). The shell becomes the single persistent layout — sidebar always visible, main panel reacts to whatever `ActiveScopeStore` currently holds, regardless of which Workspace or Folder that is.

---

### 10.1 — `SubmoduleTabsComponent` (extracted, reusable)

Pulls the tab-switching logic out of `WorkspaceDetailComponent` into its own component — this is the piece that's identical across every scope, Workspace or Folder alike.

`src/app/shell/ui/submodule-tabs.component.ts`
```ts
import { Component, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NotePanelComponent } from '../../features/note/ui/note-panel.component';
import { DocumentPanelComponent } from '../../features/document/ui/document-panel.component';
import { ScribblePanelComponent } from '../../features/scribble/ui/scribble-panel.component';
import { ChatPanelComponent } from '../../features/chat/ui/chat-panel.component';

type Tab = 'notes' | 'documents' | 'scribbles' | 'chat';

@Component({
  selector: 'app-submodule-tabs',
  standalone: true,
  imports: [HlmButtonImports, NotePanelComponent, DocumentPanelComponent, ScribblePanelComponent, ChatPanelComponent],
  template: `
    <div class="flex flex-col h-full">
      <div class="flex gap-1 border-b border-border px-2 py-1.5">
        @for (t of tabs; track t.key) {
          <button
            hlmBtn
            [variant]="tab() === t.key ? 'default' : 'ghost'"
            size="sm"
            (click)="tab.set(t.key)"
          >
            {{ t.label }}
          </button>
        }
      </div>
      <div class="flex-1 overflow-hidden">
        @switch (tab()) {
          @case ('notes') { <app-note-panel /> }
          @case ('documents') { <app-document-panel /> }
          @case ('scribbles') { <app-scribble-panel /> }
          @case ('chat') { <app-chat-panel /> }
        }
      </div>
    </div>
  `,
})
export class SubmoduleTabsComponent {
  protected readonly tab = signal<Tab>('notes');
  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'notes', label: 'Notes' },
    { key: 'documents', label: 'Documents' },
    { key: 'scribbles', label: 'Scribbles' },
    { key: 'chat', label: 'Chat' },
  ];
}
```

---

### 10.2 — `WorkspaceSidebarComponent`

Lists every Workspace; clicking one sets it as the active scope **and** expands its Folder tree inline underneath — one sidebar, no separate detail route needed.

`src/app/shell/ui/workspace-sidebar.component.ts`
```ts
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Plus, Layers } from 'lucide-angular';
import { WorkspaceStore } from '../../features/workspace/data-access/workspace.store';
import { FolderTreeComponent } from '../../features/folder/ui/folder-tree.component';
import { ActiveScopeStore } from '../../core/stores/active-scope.store';

@Component({
  selector: 'app-workspace-sidebar',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, FolderTreeComponent],
  template: `
    <div class="h-full overflow-y-auto p-2 space-y-1">
      <div class="flex items-center justify-between px-1 py-1">
        <span class="text-xs font-medium text-muted-foreground uppercase">Workspaces</span>
        <button hlmBtn variant="ghost" size="icon" (click)="createWorkspace()">
          <lucide-icon [img]="Plus" class="w-4 h-4" />
        </button>
      </div>

      @for (workspace of store.workspaces(); track workspace.id) {
        <div>
          <button
            (click)="select(workspace.id, workspace.name)"
            class="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-left"
            [class.bg-muted]="expandedId() === workspace.id"
          >
            <lucide-icon [img]="Layers" class="w-4 h-4 text-primary shrink-0" />
            <span class="truncate text-foreground">{{ workspace.name }}</span>
          </button>

          @if (expandedId() === workspace.id) {
            <div class="ml-2 mt-1">
              <app-folder-tree [workspaceId]="workspace.id" />
            </div>
          }
        </div>
      } @empty {
        <p class="text-xs text-muted-foreground px-1">No workspaces yet.</p>
      }
    </div>
  `,
})
export class WorkspaceSidebarComponent implements OnInit {
  protected readonly store = inject(WorkspaceStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly expandedId = signal<string | null>(null);
  protected readonly Plus = Plus;
  protected readonly Layers = Layers;

  ngOnInit() {
    this.store.load();
  }

  select(id: string, name: string) {
    this.expandedId.set(id);
    this.activeScope.setScope({ scopeId: id, scopeType: 'Workspace' }, name);
  }

  createWorkspace() {
    const name = prompt('Workspace name');
    if (name) this.store.create({ name });
  }
}
```
Folder selection itself (clicking a node inside `app-folder-tree`) already calls `activeScope.setScope(...)` directly — from Step 5's `FolderNodeComponent` — so nothing extra is needed here for that path.

---

### 10.3 — `AppShellComponent`

The persistent layout: sidebar + header (shows the active scope's label) + main panel.

`src/app/shell/ui/app-shell.component.ts`
```ts
import { Component, inject } from '@angular/core';
import { LucideAngularModule, Folder, Layers } from 'lucide-angular';
import { WorkspaceSidebarComponent } from './workspace-sidebar.component';
import { SubmoduleTabsComponent } from './submodule-tabs.component';
import { ActiveScopeStore } from '../../core/stores/active-scope.store';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [WorkspaceSidebarComponent, SubmoduleTabsComponent, LucideAngularModule],
  template: `
    <div class="flex h-screen bg-background">
      <aside class="w-72 border-r border-border shrink-0">
        <app-workspace-sidebar />
      </aside>

      <main class="flex-1 flex flex-col min-w-0">
        <header class="flex items-center gap-2 border-b border-border px-4 py-3">
          @if (activeScope.hasActiveScope()) {
            <lucide-icon [img]="activeScope.scope()?.scopeType === 'Folder' ? Folder : Layers" class="w-4 h-4 text-primary" />
            <h1 class="text-sm font-medium text-foreground">{{ activeScope.label() }}</h1>
          } @else {
            <h1 class="text-sm text-muted-foreground">Select or create a workspace to get started</h1>
          }
        </header>

        <div class="flex-1 overflow-hidden">
          @if (activeScope.hasActiveScope()) {
            <app-submodule-tabs />
          }
        </div>
      </main>
    </div>
  `,
})
export class AppShellComponent {
  protected readonly activeScope = inject(ActiveScopeStore);
  protected readonly Folder = Folder;
  protected readonly Layers = Layers;
}
```

---

### 10.4 — Simplify routing

The shell is now the entire app — no more separate `/workspaces` list page or `/workspaces/:id` detail route. Delete `workspace-list.component.ts` and `workspace-detail.component.ts` (their responsibilities are now `WorkspaceSidebarComponent` + `AppShellComponent`), and simplify:

`src/app/app.routes.ts`
```ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./shell/ui/app-shell.component').then(m => m.AppShellComponent),
  },
];
```

`src/app/app.component.ts` — if it currently has its own layout markup, simplify to just the router outlet:
```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class AppComponent {}
```

**Cleanup:** the `workspace.routes.ts` file and its `loadChildren` wiring from Step 4 are no longer used — remove that route registration (or leave the files in place unused if you'd rather revisit a dedicated Workspace management page later; either is fine, just not part of the primary navigation path anymore).

---

### 10.5 — Checkpoint (full app walkthrough)

1. `ng serve` — land on `/`, see the shell: sidebar (empty state: "No workspaces yet"), header: "Select or create a workspace."
2. Create a Workspace from the sidebar — confirm it appears and header updates once selected.
3. Click it — Folder tree expands inline beneath it in the sidebar, header shows the Workspace name, tab bar + Notes panel appear in the main area.
4. Create a Folder, click it — header updates to the Folder's name, all four tabs (Notes/Documents/Scribbles/Chat) reload to that Folder's own scoped content, confirming isolation still holds through the new shell.
5. Switch between tabs — confirm each panel keeps its own state (e.g. a half-typed chat draft isn't lost switching to Notes and back — this works "for free" since each panel component stays mounted via `@switch`, not destroyed/recreated... **actually verify this**: Angular's `@switch` **does** destroy/recreate on branch change, so a chat draft *will* reset switching tabs. If persistent per-tab state across switches matters, revisit with `[hidden]`-based show/hide instead of `@switch` to keep all four panels mounted simultaneously — flagging this as a real design choice, not glossing over it).
6. Full click-through: Workspace → Folder → Note create → Chat ask a question about that Note → confirm a sourced reply — the complete concept from the very first message of this conversation, now working end to end.

---

---

## Step 11: Polish Pass — Dialogs, Tiptap, Chat Sessions, Document Viewer

Four independent upgrades. Backend additions first (both are small, unblock the frontend work), then each frontend piece in order of dependency simplicity.

---

## 11.1 — Backend additions (do these first)

### Chat sessions by scope

`ChatSessionRepository` already has `GetByScopeAsync` (Step 7.6) — it was just never exposed. Add to `IChatService`/`ChatService`:

```csharp
// IChatService.cs — add:
Task<List<ChatSessionDto>> GetSessionsByScopeAsync(Guid scopeId, ScopeType scopeType);

// ChatService.cs — add:
public async Task<List<ChatSessionDto>> GetSessionsByScopeAsync(Guid scopeId, ScopeType scopeType)
{
    var sessions = await _sessions.GetByScopeAsync(scopeId, scopeType);
    return sessions.Select(s => new ChatSessionDto(s.Id, s.ScopeId, s.ScopeType, s.Title, s.CreatedAt)).ToList();
}
```

`ChatController.cs` — add:
```csharp
[HttpGet("sessions")]
public async Task<IActionResult> GetSessions([FromQuery] Guid scopeId, [FromQuery] ScopeType scopeType) =>
    Success(await _service.GetSessionsByScopeAsync(scopeId, scopeType));
```
(Uses `Success(...)` from `ApiControllerBase`, Step 8.8 — make sure `ChatController` already inherits it.)

### Document content endpoint

`IDocumentService`/`DocumentService` — add:
```csharp
// interface
Task<(Stream Stream, string ContentType, string Filename)?> GetContentAsync(Guid id);

// implementation
public async Task<(Stream, string, string)?> GetContentAsync(Guid id)
{
    var document = await _repository.GetByIdAsync(id);
    if (document is null) return null;

    var stream = await _storage.OpenReadAsync(document.StoragePath);
    var contentType = document.Filename.ToLowerInvariant() switch
    {
        var f when f.EndsWith(".pdf") => "application/pdf",
        var f when f.EndsWith(".png") => "image/png",
        var f when f.EndsWith(".jpg") || f.EndsWith(".jpeg") => "image/jpeg",
        var f when f.EndsWith(".txt") || f.EndsWith(".md") => "text/plain",
        var f when f.EndsWith(".docx") => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        var f when f.EndsWith(".xlsx") => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        _ => "application/octet-stream"
    };
    return (stream, contentType, document.Filename);
}
```

`DocumentsController.cs` — add:
```csharp
[HttpGet("{id:guid}/content")]
public async Task<IActionResult> GetContent(Guid id)
{
    var result = await _service.GetContentAsync(id);
    if (result is null) return Fail(404, "Document not found");

    var (stream, contentType, filename) = result.Value;
    return File(stream, contentType, filename); // bypasses the ApiResponse envelope on purpose — this is a raw file stream, not JSON
}
```

**Checkpoint:** restart the API, hit `GET /api/documents/{id}/content` directly in a browser tab for an uploaded file — should download or render it depending on content type.

---

## 11.2 — Replace `prompt()`/`confirm()` with `hlmDialog`

### Generic confirm dialog (used for every delete)

```bash
npx nx g @spartan-ng/cli:ui dialog
```

`src/app/shared/ui/confirm-dialog.component.ts`
```ts
import { Component, inject } from '@angular/core';
import { HlmDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';

export interface ConfirmDialogContext {
  title: string;
  message: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [...HlmDialogImports, ...HlmButtonImports],
  template: `
    <hlm-dialog-header>
      <h3 hlmDialogTitle>{{ context.title }}</h3>
      <p hlmDialogDescription>{{ context.message }}</p>
    </hlm-dialog-header>
    <hlm-dialog-footer>
      <button hlmBtn variant="ghost" (click)="dialogRef.close(false)">Cancel</button>
      <button hlmBtn variant="destructive" (click)="dialogRef.close(true)">Delete</button>
    </hlm-dialog-footer>
  `,
})
export class ConfirmDialogComponent {
  protected readonly dialogRef = inject(HlmDialogRef<boolean>);
  protected readonly context = injectBrnDialogContext<ConfirmDialogContext>();
}
```

### Generic text-input dialog (used for create/rename: Workspace name, Folder name, Note/Scribble title)

`src/app/shared/ui/text-input-dialog.component.ts`
```ts
import { Component, inject, signal } from '@angular/core';
import { HlmDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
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
      <h3 hlmDialogTitle>{{ context.title }}</h3>
    </hlm-dialog-header>
    <div class="py-2">
      <label class="text-sm text-muted-foreground">{{ context.label }}</label>
      <input hlmInput class="w-full mt-1" [(ngModel)]="value" (keyup.enter)="confirm()" autofocus />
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
  protected readonly dialogRef = inject(HlmDialogRef<string | null>);
  protected readonly context = injectBrnDialogContext<TextInputDialogContext>();
  protected readonly value = signal(this.context.initialValue ?? '');

  confirm() {
    if (this.value().trim()) this.dialogRef.close(this.value().trim());
  }
}
```

### Shared `DialogHelperService` — one place components call into

`src/app/shared/services/dialog-helper.service.ts`
```ts
import { Injectable, inject } from '@angular/core';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmDialogContext } from '../ui/confirm-dialog.component';
import { TextInputDialogComponent, TextInputDialogContext } from '../ui/text-input-dialog.component';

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
    return result ?? null;
  }
}
```

### Replace every call site

Pattern applied identically across `WorkspaceListComponent`, `FolderNodeComponent`/`FolderTreeComponent`, `NotePanelComponent`, `ScribblePanelComponent`, `DocumentPanelComponent`. Example — `WorkspaceListComponent`:

```ts
private readonly dialogs = inject(DialogHelperService);

async createDraft() {
  const name = await this.dialogs.promptText({ title: 'New Workspace', label: 'Name' });
  if (name) this.store.create({ name });
}

async rename(id: string, currentName: string) {
  const name = await this.dialogs.promptText({ title: 'Rename Workspace', label: 'Name', initialValue: currentName, confirmLabel: 'Rename' });
  if (name && name !== currentName) this.store.rename({ id, name });
}

async remove(id: string, name: string) {
  const confirmed = await this.dialogs.confirm({ title: 'Delete Workspace', message: `Delete "${name}" and everything inside it? This cannot be undone.` });
  if (confirmed) this.store.remove(id);
}
```
Apply the same `async`/`await this.dialogs.*` swap everywhere a `prompt()`/`confirm()` currently exists — mechanical, no logic changes beyond the dialog call itself.

**Checkpoint:** every create/rename/delete across all 6 modules should now open a styled modal instead of the browser's native prompt/confirm.

---

## 11.3 — Tiptap for Notes (full: tables, images, markdown import/export)

```bash
npm install @tiptap/core @tiptap/starter-kit @tiptap/extension-table @tiptap/extension-table-row @tiptap/extension-table-cell @tiptap/extension-table-header @tiptap/extension-image @tiptap/extension-link tiptap-markdown
```
Tiptap's core is framework-agnostic (not React-only, unlike Excalidraw) — it attaches directly to a `contenteditable` element, so no web-component wrapper is needed here; it's used natively inside an Angular component.

`src/app/features/note/ui/note-editor.component.ts`
```ts
import { Component, ElementRef, OnDestroy, OnInit, effect, input, output, viewChild } from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Markdown } from 'tiptap-markdown';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideAngularModule, Bold, Italic, List, Table as TableIcon, Image as ImageIcon, Link2, Download } from 'lucide-angular';

@Component({
  selector: 'app-note-editor',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule],
  template: `
    <div class="flex flex-col h-full">
      <div class="flex gap-1 border-b border-border p-2 flex-wrap">
        <button hlmBtn variant="ghost" size="icon" (click)="editor.chain().focus().toggleBold().run()">
          <lucide-icon [img]="Bold" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="editor.chain().focus().toggleItalic().run()">
          <lucide-icon [img]="Italic" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="editor.chain().focus().toggleBulletList().run()">
          <lucide-icon [img]="List" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="insertTable()">
          <lucide-icon [img]="TableIcon" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="insertImage()">
          <lucide-icon [img]="ImageIcon" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="insertLink()">
          <lucide-icon [img]="Link2" class="w-4 h-4" />
        </button>
        <button hlmBtn variant="ghost" size="icon" (click)="exportMarkdown()" class="ml-auto">
          <lucide-icon [img]="Download" class="w-4 h-4" />
        </button>
      </div>
      <div #editorHost class="flex-1 overflow-y-auto p-4 prose prose-sm max-w-none"></div>
    </div>
  `,
})
export class NoteEditorComponent implements OnInit, OnDestroy {
  readonly content = input<string>(''); // stored as markdown
  readonly contentChange = output<string>();

  private readonly hostRef = viewChild.required<ElementRef<HTMLDivElement>>('editorHost');
  editor!: Editor;

  protected readonly Bold = Bold;
  protected readonly Italic = Italic;
  protected readonly List = List;
  protected readonly TableIcon = TableIcon;
  protected readonly ImageIcon = ImageIcon;
  protected readonly Link2 = Link2;
  protected readonly Download = Download;

  ngOnInit() {
    this.editor = new Editor({
      element: this.hostRef().nativeElement,
      extensions: [
        StarterKit,
        Table.configure({ resizable: true }),
        TableRow,
        TableHeader,
        TableCell,
        Image,
        Link,
        Markdown.configure({ html: false }),
      ],
      content: this.content(), // tiptap-markdown parses markdown input directly
      onUpdate: ({ editor }) => {
        const markdown = editor.storage.markdown.getMarkdown();
        this.contentChange.emit(markdown);
      },
    });
  }

  ngOnDestroy() {
    this.editor.destroy();
  }

  insertTable() {
    this.editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }

  insertImage() {
    const url = prompt('Image URL'); // acceptable here — a URL prompt is low-stakes; swap for the dialog if you want full consistency
    if (url) this.editor.chain().focus().setImage({ src: url }).run();
  }

  insertLink() {
    const url = prompt('Link URL');
    if (url) this.editor.chain().focus().setLink({ href: url }).run();
  }

  exportMarkdown() {
    const markdown = this.editor.storage.markdown.getMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'note.md';
    link.click();
  }
}
```

**Update `NotePanelComponent`** — swap the `<textarea>` for `<app-note-editor>`:
```ts
// imports: add NoteEditorComponent
// template, replace the <textarea ...> block with:
<app-note-editor
  [content]="note.content"
  (contentChange)="onContentChange($event, note)"
/>
```
```ts
private readonly contentChanges$ = new Subject<{ id: string; title: string; content: string }>();

constructor() {
  // ...existing effect...
  this.contentChanges$.pipe(debounceTime(800), takeUntilDestroyed()).subscribe(payload =>
    this.noteStore.update({ id: payload.id, request: { title: payload.title, content: payload.content } })
  );
}

onContentChange(content: string, note: Note) {
  this.contentChanges$.next({ id: note.id, title: note.title, content });
}
```
Same debounce pattern as Scribble's autosave (Step 8) — Tiptap fires `onUpdate` on every keystroke, so it needs the same 800ms pause-based save, not save-per-keystroke.

**Note on `content` being markdown, not HTML:** the backend's `Note.Content` field stores whatever string you send — no backend change needed, since `tiptap-markdown` handles converting markdown ↔ Tiptap's internal document format on both load and save. The embedding/extraction pipeline (backend Step 6) just embeds the raw markdown text as-is, which is fine for RAG purposes (plain-text search doesn't care about markdown syntax much).

**Checkpoint:** open a Note, format some text (bold, a list, a table, an image via URL), reload the page — confirm it round-trips correctly through markdown. Click "export markdown" — confirm a `.md` file downloads with the correct content.

---

## 11.4 — Chat: session list + auto-resume + "New Chat"

### Service — add the sessions-list call
```ts
// chat.service.ts — add:
getSessions(scope: Scope) {
  return this.api.get<ChatSession[]>(`${this.base}/sessions`, scopeToParams(scope));
}
```

### Store — auto-resume logic
```ts
// chat.store.ts — replace startSession's rxMethod with a scope-aware version:

resumeOrStart: rxMethod<Scope>(
  pipe(
    tap(() => patchState(store, { messages: [], error: null })),
    switchMap(scope => service.getSessions(scope).pipe(
      switchMap(sessions => {
        if (sessions.length > 0) {
          // most recent first — resume it
          const latest = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          patchState(store, { session: latest });
          return service.getHistory(latest.id);
        }
        // no existing session — start one
        return service.createSession({ ...scope, title: `Chat — ${new Date().toLocaleString()}` }).pipe(
          switchMap(session => {
            patchState(store, { session });
            return [[] as ChatMessage[]]; // brand-new session, empty history
          })
        );
      }),
      tapResponse({
        next: messages => patchState(store, { messages }),
        error: (err: Error) => patchState(store, { error: err.message }),
      })
    ))
  )
),

startNewSession: rxMethod<Scope>(
  pipe(
    tap(() => patchState(store, { messages: [], error: null })),
    exhaustMap(scope => service.createSession({ ...scope, title: `Chat — ${new Date().toLocaleString()}` }).pipe(
      tapResponse({
        next: session => patchState(store, { session }),
        error: (err: Error) => patchState(store, { error: err.message }),
      })
    ))
  )
),
```
Remove the old `startSession`/`loadHistory` methods — `resumeOrStart` replaces both for the scope-change case; `startNewSession` is only for the explicit "New Chat" button.

### Component — swap the effect, add the button
```ts
// chat-panel.component.ts

constructor() {
  effect(() => {
    const scope = this.activeScope.scope();
    if (scope) this.store.resumeOrStart(scope);
  });
  // ...afterRenderEffect unchanged
}

startNew() {
  const scope = this.activeScope.scope();
  if (scope) this.store.startNewSession(scope);
}
```
Add to the template, in the header area (add a small header row above the message list if one doesn't exist yet):
```html
<div class="flex items-center justify-between border-b border-border px-3 py-2">
  <span class="text-xs font-medium text-muted-foreground uppercase">{{ store.session()?.title }}</span>
  <button hlmBtn variant="ghost" size="sm" (click)="startNew()">New Chat</button>
</div>
```

**Checkpoint:** open a Folder's Chat, send a message, switch to another Folder and back — confirm the original conversation is still there (auto-resume). Click "New Chat" — confirm a fresh empty session starts, and switching away and back now resumes *that* new one (most-recent-first logic working).

---

## 11.5 — Document viewer (PDF, images, text, docx, xlsx)

```bash
npm install ngx-extended-pdf-viewer mammoth xlsx
```
- **PDF:** `ngx-extended-pdf-viewer` — open-source Angular wrapper around Mozilla's `pdf.js`, accessible (keyboard nav, screen-reader-friendly toolbar), actively maintained.
- **docx:** `mammoth` — converts `.docx` to HTML client-side, no server round-trip beyond fetching the raw file.
- **xlsx/csv:** `xlsx` (SheetJS community build) — parses spreadsheet bytes into a table structure in-browser.
- **Images/text:** no package needed — native `<img>` / fetched text.

`src/app/features/document/ui/document-viewer.component.ts`
```ts
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { environment } from '../../../../environments/environment';
import { Document } from '../data-access/document.model';

type ViewerKind = 'pdf' | 'image' | 'text' | 'docx' | 'xlsx' | 'unsupported';

@Component({
  selector: 'app-document-viewer',
  standalone: true,
  imports: [NgxExtendedPdfViewerModule],
  template: `
    @switch (kind()) {
      @case ('pdf') {
        <ngx-extended-pdf-viewer [src]="fileUrl()" height="100%" useBrowserLocale="true" />
      }
      @case ('image') {
        <img [src]="fileUrl()" class="max-w-full h-auto mx-auto" [alt]="document().filename" />
      }
      @case ('text') {
        <pre class="p-4 text-sm whitespace-pre-wrap text-foreground">{{ textContent() }}</pre>
      }
      @case ('docx') {
        <div class="prose prose-sm max-w-none p-4" [innerHTML]="htmlContent()"></div>
      }
      @case ('xlsx') {
        <div class="p-4 overflow-auto" [innerHTML]="htmlContent()"></div>
      }
      @case ('unsupported') {
        <div class="p-4 text-muted-foreground text-sm">
          Preview not supported for this file type.
          <a [href]="fileUrl()" target="_blank" class="text-primary underline">Download instead</a>
        </div>
      }
    }
  `,
})
export class DocumentViewerComponent {
  readonly document = input.required<Document>();

  private readonly http = inject(HttpClient);
  protected readonly fileUrl = computed(() => `${environment.apiUrl}/documents/${this.document().id}/content`);
  protected readonly kind = computed<ViewerKind>(() => this.detectKind(this.document().filename));
  protected readonly textContent = signal('');
  protected readonly htmlContent = signal('');

  constructor() {
    effect(() => {
      const kind = this.kind();
      const url = this.fileUrl();

      if (kind === 'text') {
        this.http.get(url, { responseType: 'text' }).subscribe(text => this.textContent.set(text));
      }
      if (kind === 'docx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe(async buffer => {
          const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
          this.htmlContent.set(result.value);
        });
      }
      if (kind === 'xlsx') {
        this.http.get(url, { responseType: 'arraybuffer' }).subscribe(buffer => {
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          this.htmlContent.set(XLSX.utils.sheet_to_html(firstSheet));
        });
      }
    });
  }

  private detectKind(filename: string): ViewerKind {
    const ext = filename.toLowerCase().split('.').pop();
    if (ext === 'pdf') return 'pdf';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext ?? '')) return 'image';
    if (['txt', 'md'].includes(ext ?? '')) return 'text';
    if (ext === 'docx') return 'docx';
    if (['xlsx', 'csv'].includes(ext ?? '')) return 'xlsx';
    return 'unsupported';
  }
}
```

> Security note: `[innerHTML]` for docx/xlsx output renders raw HTML from `mammoth`/`xlsx` — both libraries produce structural markup (not user-controllable script content, since it's derived from your own uploaded files), but if this app ever accepts documents from untrusted sources, sanitize via Angular's `DomSanitizer` before binding.

### Wire into `DocumentPanelComponent`

Add a selected-document state and render the viewer alongside the list, same left-list/right-detail layout as Notes:
```ts
// document-panel.component.ts — add:
protected readonly selected = signal<Document | null>(null);

select(doc: Document) { this.selected.set(doc); }
```
```html
<!-- wrap existing template in a flex row; list to the left (as it already is), add: -->
<div class="flex-1">
  @if (selected(); as doc) {
    <app-document-viewer [document]="doc" />
  } @else {
    <p class="p-4 text-muted-foreground text-sm">Select a document to preview.</p>
  }
</div>
```
Add `(click)="select(doc)"` to each list item, and add `DocumentViewerComponent` to the component's `imports`.

**Checkpoint:** upload one file of each type (pdf, png, txt, docx, xlsx) — click each in the list, confirm each renders inline via its correct path. Try an unsupported type (e.g. `.zip`) — confirm the fallback "Download instead" link works and hits the content endpoint directly.

---

*Polish pass complete: real dialogs everywhere, rich-text Notes with tables/images/markdown export, resumable Chat sessions, and inline previews for the most common Document types. Remaining open items are the ones already tracked in the post-MVP roadmap (tests, Scribble OCR, packaging).*

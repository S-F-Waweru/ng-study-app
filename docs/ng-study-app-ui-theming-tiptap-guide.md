# ng-study-app UI, Theming, Tiptap, Signals, and UX Refinement Guide

> Project-specific implementation guide for `C:\Code\Personal\ng-study-app`  
> Audited: 2026-08-25  
> Current frontend: Angular 21.2, Tailwind CSS 4.1, SpartanNG 1.3, NgRx Signal Store 21.1, Tiptap 3.30

## 1. Purpose

This guide continues from `frontend-guide (4).md`, but it is based on the code that actually exists now. Follow it in order to:

- make the application visually coherent;
- understand the current frontend architecture;
- add a runtime theme service using Angular signals;
- let a user change light/dark/system mode, palette, UI font, editor font, density, and radius;
- create useful experience presets such as Focus, Reading, Night Study, and Creative;
- fix the Tiptap note editor's layout, styling, lifecycle, state synchronization, and accessibility;
- improve autosave feedback and prevent cross-note save cancellation;
- make the shell, sidebars, tabs, forms, empty states, loading states, and errors consistent;
- improve responsive behavior, keyboard support, focus visibility, and screen-reader usability;
- verify each stage before moving to the next one.

This is a refinement plan, not a command to rewrite the application. Make one phase at a time, run the checkpoint, and commit it before continuing.

---

## 2. What the earlier guide got right—and what must change

Keep these ideas from the earlier guide:

- Use semantic tokens such as `background`, `foreground`, `primary`, and `muted`; do not scatter fixed color classes through features.
- Keep feature code as vertical slices: `data-access/` for state/API and `ui/` for components.
- Use `ActiveScopeStore` as the source of truth for the current Workspace or Folder.
- Use NgRx Signal Store for server/domain state and local Angular signals for component-only state.
- Use SpartanNG Brain for behavior/accessibility and the copied Helm layer for styling.
- Debounce high-frequency editor and canvas changes before calling the API.

Correct these parts:

1. **The repository is Angular 21, not Angular 22.** Implement for the installed packages. Upgrade separately; do not mix an upgrade into a UI refactor.
2. **The installed SpartanNG preset already maps its semantic CSS variables into Tailwind utilities.** Do not duplicate that mapping with the earlier guide's `hsl(var(--...))` block.
3. **This repository uses direct `oklch(...)` values.** The earlier HSL triples such as `222 89% 55%` are not drop-in replacements for the current tokens.
4. **`components.json` uses Spartan's `vega` style.** Changing that file only affects components regenerated later; it is not a runtime theme switch.
5. **The previous guide defined static tokens but no runtime service, persistence, system-mode listener, font selection, or theme UI.** This guide adds those layers.
6. **The previous Tiptap example is only a minimal integration.** It does not solve editor height, external note switching, toolbar state, accessible button names, save status, global content styling, or URL cleanup.
7. **The app already contains styled dialog helpers, but several current components still call `prompt()` and `confirm()`.** Complete that migration rather than introducing another dialog system.

---

## 3. Current architecture in plain language

The current application has four kinds of state. Keep their responsibilities separate.

```text
Backend/API state
  -> feature service
  -> NgRx Signal Store
  -> feature component

Current navigation context
  -> ActiveScopeStore
  -> Notes/Documents/Scribbles/Chat reload for that scope

Local interaction state
  -> component signal
  -> selected tab, expanded node, draft input, open/closed state

Presentation preferences
  -> ThemeService signal
  -> attributes/classes on <html>
  -> CSS semantic tokens
  -> Tailwind utilities + Spartan components + Tiptap content
```

### 3.1 The important boundaries

| Concern | Correct home | Examples |
|---|---|---|
| API entities and request state | feature Signal Store | notes, workspaces, loading, API error |
| API calls | feature service | `NoteService`, `WorkspaceService` |
| active Workspace/Folder | `ActiveScopeStore` | scope ID, scope type, label |
| theme preference | `ThemeService` | mode, palette, font, density |
| temporary component interaction | component signals | current tab, menu open, chat draft |
| reusable behavior/UI | `shared/` or generated `libs/ui/` | dialogs, buttons, inputs |

Do not put theme preferences in `NoteStore` or `WorkspaceStore`. Theme state is not business data. Likewise, do not make feature components call `document.documentElement` directly. That DOM mutation belongs in `ThemeService`.

### 3.2 How the theme pipeline should work

```text
Theme settings UI
  -> ThemeService.set...()
  -> settings signal changes
  -> service applies .dark and data-* attributes to <html>
  -> CSS selectors change semantic token values
  -> bg-primary/text-foreground/etc. update everywhere
  -> Spartan Helm components inherit the same values
  -> Tiptap's global CSS also reads the same values
```

This is why components should use `bg-background`, `text-foreground`, `border-border`, and similar semantic classes instead of `bg-blue-600`, `text-zinc-900`, or `text-red-600`.

---

## 4. Audit of the current repository

### 4.1 What is already strong

- Standalone Angular components and signal inputs/queries are in use.
- The features are separated into `data-access` and `ui` folders.
- `ActiveScopeStore` gives Notes, Documents, Scribbles, and Chat a shared scope model.
- SpartanNG Helm components are copied into `libs/ui`, so the application owns its visual layer.
- The global stylesheet already has complete light and dark Spartan token sets.
- `DialogHelperService`, `ConfirmDialogComponent`, and `TextInputDialogComponent` already exist.
- Note and Scribble changes are debounced before save.
- Tiptap content is stored as Markdown, which is useful for search/RAG and export.

### 4.2 Problems to fix first

| Priority | Current issue | User impact | Fix |
|---|---|---|---|
| P0 | Tiptap is created in `ngOnInit()` while its required view element may not yet be ready | editor can fail or behave inconsistently | create it in `ngAfterViewInit()` |
| P0 | Note editor parents do not maintain a complete `h-full/min-h-0` chain | editor can collapse or scroll incorrectly | fix the panel/editor flex hierarchy |
| P0 | `content` is read only during editor creation | selecting another note can leave old content in the editor | synchronize `documentId` and `content` into Tiptap |
| P0 | `selected` stores a detached `Note` object | server/store updates do not update the selected object | store selected ID and derive the Note from the store |
| P0 | `NoteStore.update` uses one global `switchMap` | editing a second note can cancel a first note's save | use `concatMap` initially, or group updates by note ID |
| P1 | `prose prose-sm` is used but `@tailwindcss/typography` is not installed | those classes do not provide the expected rich-text styling | add explicit global Tiptap CSS (recommended) |
| P1 | toolbar icon buttons lack accessible names and active states | keyboard/screen-reader users cannot identify controls; state is unclear | add labels, tooltips/titles, `aria-pressed`, disabled states |
| P1 | most create/delete actions still use native `prompt/confirm` | UI feels inconsistent and cannot be themed | use the existing dialog helper everywhere |
| P1 | fixed `w-72`/`w-64` sidebars have no mobile plan | content becomes cramped or inaccessible | responsive drawer/collapsible navigation |
| P1 | errors use `text-red-600` | inconsistent dark mode and semantic theme | add destructive/status tokens and shared alert pattern |
| P1 | selection relies mostly on background color | weak focus/current-item semantics | add `aria-current`, foreground change, focus ring |
| P2 | two app-shell implementations and old Workspace screens remain | architectural confusion and duplicated behavior | identify the active shell and archive/remove stale code in a separate commit |
| P2 | `//view document` appears inside a template | can render as visible text | replace it with an HTML comment or remove it |
| P2 | exported object URLs are not revoked | small memory leak after repeated exports | revoke the URL after click |
| P2 | Google font loading has no local fallback strategy | offline/privacy/performance concerns | keep robust stacks; self-host later if needed |

Do not begin with animations or decorative gradients. Fix P0 state/layout issues and P1 interaction consistency first.

---

## 5. The target design system

Use three layers of tokens.

### 5.1 Layer A: semantic color tokens

These answer **what a color means**, not what hue it is:

- `--background`, `--foreground`
- `--card`, `--card-foreground`
- `--popover`, `--popover-foreground`
- `--primary`, `--primary-foreground`
- `--secondary`, `--secondary-foreground`
- `--muted`, `--muted-foreground`
- `--accent`, `--accent-foreground`
- `--destructive`
- `--border`, `--input`, `--ring`
- Spartan sidebar tokens
- custom `--success`, `--warning`, and their foreground/surface tokens

Feature templates consume these meanings. They should not know that the current primary hue is indigo or forest green.

### 5.2 Layer B: foundation tokens

These make spacing and typography coherent:

- `--font-sans`: navigation, buttons, fields, labels
- `--font-editor`: note content only
- `--editor-font-size`, `--editor-line-height`, `--editor-measure`
- `--radius`
- `--control-height`
- `--app-sidebar-width`, `--feature-sidebar-width`
- `--content-padding`
- `--motion-fast`, `--motion-normal`

### 5.3 Layer C: experience presets

A preset is a named group of settings, not another parallel styling system.

| Preset | Mode | Palette | UI font | Editor font | Density | Intended use |
|---|---|---|---|---|---|---|
| Standard | system | indigo | Inter | sans | comfortable | everyday navigation |
| Focus | system | forest | Inter | sans | compact | concentrated note-taking |
| Reading | light | amber | system | serif | comfortable | long documents/notes |
| Night Study | dark | indigo | Inter | sans | comfortable | low-light sessions |
| Creative | system | berry | Inter | handwritten | comfortable | brainstorming/scribbles |

Keep the UI font readable. A handwriting font can be attractive in the note body, but it should not be the default for buttons, labels, folders, and dialogs.

---

## 6. Implementation plan

Follow these phases in order.

```text
Phase 0  Baseline and cleanup boundary
Phase 1  Token files and global foundations
Phase 2  Theme model and signal service
Phase 3  No-flash initialization and root wiring
Phase 4  Theme settings UI and presets
Phase 5  Tiptap lifecycle, synchronization, and styles
Phase 6  Note selection and autosave correctness
Phase 7  Shell responsiveness and layout coherence
Phase 8  Shared interaction patterns and accessibility
Phase 9  Tests and final UX validation
```

Make one commit per phase. Suggested commit names are included later.

---

## 7. Phase 0 — establish a safe baseline

From `C:\Code\Personal\ng-study-app`:

```powershell
npm.cmd run build
npm.cmd test -- --run
```

Record existing failures before changing code. Do not treat a pre-existing backend connection failure as a theming regression.

Also record screenshots at these widths:

- 1440 × 900;
- 1024 × 768;
- 768 × 1024;
- 390 × 844.

Walk through this flow:

1. Open a Workspace.
2. Open a Folder.
3. Create and edit a Note.
4. Switch to another Note and back.
5. Upload and preview a Document.
6. Open a Scribble.
7. Send a Chat message.

This is your comparison baseline.

### Cleanup boundary

The active route loads `src/app/layout/ui/app-shell.component.ts`. There is also `src/app/layout/app-shell.component.ts` plus older Workspace list/detail components. Do not delete them while implementing theme state. First use `rg` to prove they have no active imports, then remove or archive them in a separate cleanup commit.

Checkpoint:

- baseline build/test result is written down;
- screenshots exist;
- no feature behavior has changed yet.

---

## 8. Phase 1 — organize global tokens and foundations

### 8.1 Recommended stylesheet structure

Create:

```text
src/styles.css
src/styles/
  tokens.css
  foundations.css
  editor.css
```

Keep Tailwind and Spartan imports in `src/styles.css`:

```css
@layer theme, base, components, utilities;
@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/preflight.css' layer(base);
@import 'tailwindcss/utilities.css';
@import '@spartan-ng/brain/hlm-tailwind-preset.css';

@import './styles/tokens.css';
@import './styles/foundations.css';
@import './styles/editor.css';
```

The Spartan preset already contains `@theme inline` mappings for its semantic tokens. Only map tokens that Spartan does not provide.

### 8.2 `src/styles/tokens.css`

Move the current `:root` and `.dark` semantic token sets here. Preserve their OKLCH form. Then add foundation and status tokens:

```css
:root {
  color-scheme: light;

  /* Typography */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-editor: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --editor-font-size: 1rem;
  --editor-line-height: 1.75;
  --editor-measure: 72ch;

  /* Shape and layout */
  --radius: 0.625rem;
  --control-height: 2.25rem;
  --app-sidebar-width: 18rem;
  --feature-sidebar-width: 16rem;
  --content-padding: 1rem;

  /* Motion */
  --motion-fast: 120ms;
  --motion-normal: 180ms;

  /* Keep the complete existing Spartan light token set here. */
  --background: oklch(1 0 0);
  --foreground: oklch(0.147 0.004 49.25);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.147 0.004 49.25);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.147 0.004 49.25);
  --primary: oklch(0.48 0.19 270);
  --primary-foreground: oklch(0.985 0.001 106.423);
  --secondary: oklch(0.97 0.006 270);
  --secondary-foreground: oklch(0.22 0.02 270);
  --muted: oklch(0.97 0.006 270);
  --muted-foreground: oklch(0.52 0.03 270);
  --accent: oklch(0.95 0.02 270);
  --accent-foreground: oklch(0.25 0.06 270);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.91 0.012 270);
  --input: oklch(0.91 0.012 270);
  --ring: oklch(0.58 0.18 270);

  --sidebar: oklch(0.985 0.004 270);
  --sidebar-foreground: var(--foreground);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: var(--accent);
  --sidebar-accent-foreground: var(--accent-foreground);
  --sidebar-border: var(--border);
  --sidebar-ring: var(--ring);

  /* Additional semantic states */
  --success: oklch(0.55 0.15 150);
  --success-surface: oklch(0.96 0.035 150);
  --warning: oklch(0.62 0.16 75);
  --warning-surface: oklch(0.97 0.05 85);
}

:root.dark {
  color-scheme: dark;

  /* Keep the complete existing dark token set. */
  --background: oklch(0.15 0.012 270);
  --foreground: oklch(0.97 0.006 270);
  --card: oklch(0.19 0.016 270);
  --card-foreground: var(--foreground);
  --popover: var(--card);
  --popover-foreground: var(--foreground);
  --primary: oklch(0.72 0.15 270);
  --primary-foreground: oklch(0.16 0.03 270);
  --secondary: oklch(0.25 0.025 270);
  --secondary-foreground: var(--foreground);
  --muted: oklch(0.23 0.02 270);
  --muted-foreground: oklch(0.72 0.025 270);
  --accent: oklch(0.27 0.04 270);
  --accent-foreground: var(--foreground);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 12%);
  --input: oklch(1 0 0 / 16%);
  --ring: oklch(0.67 0.13 270);

  --sidebar: oklch(0.18 0.016 270);
  --sidebar-foreground: var(--foreground);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: var(--accent);
  --sidebar-accent-foreground: var(--accent-foreground);
  --sidebar-border: var(--border);
  --sidebar-ring: var(--ring);

  --success: oklch(0.72 0.14 150);
  --success-surface: oklch(0.25 0.055 150);
  --warning: oklch(0.78 0.14 80);
  --warning-surface: oklch(0.27 0.05 75);
}

@theme inline {
  --color-success: var(--success);
  --color-success-surface: var(--success-surface);
  --color-warning: var(--warning);
  --color-warning-surface: var(--warning-surface);
}
```

The values above are a coherent starting palette, not a brand requirement. Use a contrast checker before finalizing them.

### 8.3 Palette selectors

Palettes should mainly change primary/accent/ring colors. Light/dark mode still controls surface brightness.

```css
:root[data-palette='forest'] {
  --primary: oklch(0.48 0.13 155);
  --primary-foreground: oklch(0.985 0.01 150);
  --accent: oklch(0.94 0.04 150);
  --accent-foreground: oklch(0.27 0.07 155);
  --ring: oklch(0.57 0.13 155);
}

:root.dark[data-palette='forest'] {
  --primary: oklch(0.72 0.13 155);
  --primary-foreground: oklch(0.16 0.035 155);
  --accent: oklch(0.26 0.055 155);
  --accent-foreground: oklch(0.94 0.025 155);
  --ring: oklch(0.68 0.12 155);
}

:root[data-palette='amber'] {
  --primary: oklch(0.58 0.15 65);
  --primary-foreground: oklch(0.99 0.01 90);
  --accent: oklch(0.95 0.055 85);
  --accent-foreground: oklch(0.31 0.08 55);
  --ring: oklch(0.64 0.14 70);
}

:root.dark[data-palette='amber'] {
  --primary: oklch(0.78 0.14 78);
  --primary-foreground: oklch(0.20 0.04 55);
  --accent: oklch(0.29 0.055 65);
  --accent-foreground: oklch(0.95 0.035 85);
  --ring: oklch(0.74 0.13 75);
}

:root[data-palette='berry'] {
  --primary: oklch(0.52 0.20 335);
  --primary-foreground: oklch(0.99 0.005 335);
  --accent: oklch(0.95 0.035 335);
  --accent-foreground: oklch(0.30 0.09 335);
  --ring: oklch(0.60 0.17 335);
}

:root.dark[data-palette='berry'] {
  --primary: oklch(0.73 0.16 335);
  --primary-foreground: oklch(0.19 0.04 335);
  --accent: oklch(0.28 0.06 335);
  --accent-foreground: oklch(0.95 0.025 335);
  --ring: oklch(0.70 0.15 335);
}
```

The default `indigo` palette can use the base values and needs no selector.

### 8.4 Font, density, and radius selectors

```css
:root[data-ui-font='inter'] {
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

:root[data-ui-font='system'] {
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

:root[data-editor-font='sans'] {
  --font-editor: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --editor-font-size: 1rem;
  --editor-line-height: 1.75;
}

:root[data-editor-font='serif'] {
  --font-editor: Georgia, Cambria, 'Times New Roman', serif;
  --editor-font-size: 1.0625rem;
  --editor-line-height: 1.82;
}

:root[data-editor-font='handwritten'] {
  --font-editor: 'Caveat', 'Segoe Print', cursive;
  --editor-font-size: 1.25rem;
  --editor-line-height: 1.65;
}

:root[data-density='compact'] {
  --control-height: 2rem;
  --content-padding: 0.75rem;
}

:root[data-density='comfortable'] {
  --control-height: 2.25rem;
  --content-padding: 1rem;
}

:root[data-radius='square'] { --radius: 0.25rem; }
:root[data-radius='soft'] { --radius: 0.625rem; }
:root[data-radius='round'] { --radius: 1rem; }
```

### 8.5 `src/styles/foundations.css`

```css
@layer base {
  * {
    @apply border-border outline-ring/50;
  }

  html {
    font-family: var(--font-sans);
    background: var(--background);
  }

  body {
    @apply min-h-dvh bg-background text-foreground antialiased;
    margin: 0;
  }

  button,
  input,
  textarea,
  select {
    font: inherit;
  }

  ::selection {
    background: color-mix(in oklch, var(--primary) 28%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Checkpoint:

- `bg-background`, `text-foreground`, `bg-primary`, and Spartan buttons still work;
- toggling `.dark` in DevTools still changes all semantic surfaces;
- changing `data-palette`, `data-ui-font`, and `data-editor-font` in DevTools works;
- no component has a fixed palette color added to it.

---

## 9. Phase 2 — add the signal-based ThemeService

Create `src/app/core/theme/theme.model.ts`:

```ts
export const THEME_MODES = ['light', 'dark', 'system'] as const;
export const THEME_PALETTES = ['indigo', 'forest', 'amber', 'berry'] as const;
export const UI_FONTS = ['inter', 'system'] as const;
export const EDITOR_FONTS = ['sans', 'serif', 'handwritten'] as const;
export const DENSITIES = ['compact', 'comfortable'] as const;
export const RADII = ['square', 'soft', 'round'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];
export type ThemePalette = (typeof THEME_PALETTES)[number];
export type UiFont = (typeof UI_FONTS)[number];
export type EditorFont = (typeof EDITOR_FONTS)[number];
export type Density = (typeof DENSITIES)[number];
export type Radius = (typeof RADII)[number];

export interface ThemeSettings {
  mode: ThemeMode;
  palette: ThemePalette;
  uiFont: UiFont;
  editorFont: EditorFont;
  density: Density;
  radius: Radius;
}

export const DEFAULT_THEME: Readonly<ThemeSettings> = {
  mode: 'system',
  palette: 'indigo',
  uiFont: 'inter',
  editorFont: 'sans',
  density: 'comfortable',
  radius: 'soft',
};

export type ThemePresetId = 'standard' | 'focus' | 'reading' | 'night' | 'creative';

export const THEME_PRESETS: Readonly<Record<ThemePresetId, ThemeSettings>> = {
  standard: { ...DEFAULT_THEME },
  focus: {
    mode: 'system', palette: 'forest', uiFont: 'inter', editorFont: 'sans',
    density: 'compact', radius: 'soft',
  },
  reading: {
    mode: 'light', palette: 'amber', uiFont: 'system', editorFont: 'serif',
    density: 'comfortable', radius: 'soft',
  },
  night: {
    mode: 'dark', palette: 'indigo', uiFont: 'inter', editorFont: 'sans',
    density: 'comfortable', radius: 'soft',
  },
  creative: {
    mode: 'system', palette: 'berry', uiFont: 'inter', editorFont: 'handwritten',
    density: 'comfortable', radius: 'round',
  },
};
```

Create `src/app/core/theme/theme.service.ts`:

```ts
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  DEFAULT_THEME,
  DENSITIES,
  EDITOR_FONTS,
  RADII,
  THEME_MODES,
  THEME_PALETTES,
  THEME_PRESETS,
  ThemeMode,
  ThemePresetId,
  ThemeSettings,
  UI_FONTS,
} from './theme.model';

const STORAGE_KEY = 'ng-study-app.theme.v1';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly systemDark = signal(false);
  private readonly settingsState = signal<ThemeSettings>(this.readSettings());

  readonly settings = this.settingsState.asReadonly();
  readonly resolvedMode = computed<'light' | 'dark'>(() => {
    const mode = this.settings().mode;
    return mode === 'system' ? (this.systemDark() ? 'dark' : 'light') : mode;
  });
  readonly isDark = computed(() => this.resolvedMode() === 'dark');

  constructor() {
    if (this.isBrowser) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      this.systemDark.set(media.matches);

      const listener = (event: MediaQueryListEvent) => this.systemDark.set(event.matches);
      media.addEventListener('change', listener);
      this.destroyRef.onDestroy(() => media.removeEventListener('change', listener));
    }

    effect(() => {
      const settings = this.settings();
      const resolvedMode = this.resolvedMode();
      this.applyToDocument(settings, resolvedMode);
      this.persist(settings);
    });
  }

  setMode(mode: ThemeMode): void {
    this.patch({ mode });
  }

  patch(patch: Partial<ThemeSettings>): void {
    this.settingsState.update((current) => ({ ...current, ...patch }));
  }

  applyPreset(preset: ThemePresetId): void {
    this.settingsState.set({ ...THEME_PRESETS[preset] });
  }

  reset(): void {
    this.settingsState.set({ ...DEFAULT_THEME });
  }

  private applyToDocument(settings: ThemeSettings, mode: 'light' | 'dark'): void {
    if (!this.isBrowser) return;

    const root = this.document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.setAttribute('data-theme-mode', settings.mode);
    root.setAttribute('data-palette', settings.palette);
    root.setAttribute('data-ui-font', settings.uiFont);
    root.setAttribute('data-editor-font', settings.editorFont);
    root.setAttribute('data-density', settings.density);
    root.setAttribute('data-radius', settings.radius);
  }

  private persist(settings: ThemeSettings): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable in private/restricted browser contexts.
    }
  }

  private readSettings(): ThemeSettings {
    if (!this.isBrowser) return { ...DEFAULT_THEME };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_THEME };
      const value = JSON.parse(raw) as Partial<ThemeSettings>;

      return {
        mode: THEME_MODES.includes(value.mode as ThemeMode) ? value.mode! : DEFAULT_THEME.mode,
        palette: THEME_PALETTES.includes(value.palette as never)
          ? value.palette!
          : DEFAULT_THEME.palette,
        uiFont: UI_FONTS.includes(value.uiFont as never) ? value.uiFont! : DEFAULT_THEME.uiFont,
        editorFont: EDITOR_FONTS.includes(value.editorFont as never)
          ? value.editorFont!
          : DEFAULT_THEME.editorFont,
        density: DENSITIES.includes(value.density as never)
          ? value.density!
          : DEFAULT_THEME.density,
        radius: RADII.includes(value.radius as never) ? value.radius! : DEFAULT_THEME.radius,
      };
    } catch {
      return { ...DEFAULT_THEME };
    }
  }
}
```

### Why signals are correct here

- `settingsState` is writable source state.
- `resolvedMode` and `isDark` are derived, so they are `computed`.
- Applying preferences to the imperative DOM and local storage is a side effect, so `effect` is appropriate.
- Components read `settings()` and automatically update without subscriptions.
- The service exposes read-only state and explicit mutation methods.

Do not copy signal values into more signals with effects. Derive them with `computed`. Use effects only at the boundary to the DOM, storage, third-party editors, canvas, analytics, or similar imperative APIs.

Checkpoint:

- service unit tests can instantiate the service;
- changing a setting updates the corresponding `<html>` attribute;
- system mode changes when the OS color preference changes;
- invalid stored JSON falls back to defaults;
- no feature store imports `ThemeService`.

---

## 10. Phase 3 — initialize the theme and prevent a color flash

### 10.1 Ensure the service is created

Inject it in the root component:

```ts
import { Component, inject } from '@angular/core';
import { ThemeService } from './core/theme/theme.service';

export class App {
  private readonly theme = inject(ThemeService);
}
```

The field exists to instantiate the root service. The template does not need to reference it.

### 10.2 Apply the saved theme before Angular paints

Without early initialization, a saved dark theme may briefly show the light theme. Put this short script in `src/index.html` inside `<head>`, before the closing `</head>`:

```html
<script>
  (() => {
    try {
      const key = 'ng-study-app.theme.v1';
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      const systemDark = matchMedia('(prefers-color-scheme: dark)').matches;
      const dark = saved.mode === 'dark' || (saved.mode !== 'light' && systemDark);
      const root = document.documentElement;

      root.classList.toggle('dark', dark);
      root.dataset.palette = saved.palette || 'indigo';
      root.dataset.uiFont = saved.uiFont || 'inter';
      root.dataset.editorFont = saved.editorFont || 'sans';
      root.dataset.density = saved.density || 'comfortable';
      root.dataset.radius = saved.radius || 'soft';
    } catch {
      // Defaults in tokens.css remain active.
    }
  })();
</script>
```

If the application later adopts a strict Content Security Policy, move this code to a small static file or add a nonce. If SSR is added later, emit the initial attributes server-side from a cookie instead of relying only on local storage.

Checkpoint:

- select dark mode, reload, and confirm there is no light flash;
- select system mode and switch OS theme;
- reload with corrupt stored JSON and confirm the app still boots.

---

## 11. Phase 4 — build the theme settings UI

Start with native `<select>` controls. They are accessible, reliable, and do not require generating another Spartan component. Replace them with a Spartan select later only if there is a clear visual benefit.

Create `src/app/shared/ui/theme-settings.component.ts`:

```ts
import { Component, inject } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { ThemeService } from '../../core/theme/theme.service';
import {
  DENSITIES,
  EDITOR_FONTS,
  RADII,
  THEME_MODES,
  THEME_PALETTES,
  ThemePresetId,
  UI_FONTS,
} from '../../core/theme/theme.model';

@Component({
  selector: 'app-theme-settings',
  standalone: true,
  imports: [HlmButtonImports],
  template: `
    <details class="rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-2">
      <summary class="cursor-pointer select-none text-sm font-medium text-sidebar-foreground">
        Appearance
      </summary>

      <div class="mt-3 grid gap-3">
        <div class="grid grid-cols-2 gap-2" aria-label="Experience presets">
          @for (preset of presets; track preset.id) {
            <button hlmBtn size="sm" variant="outline" (click)="theme.applyPreset(preset.id)">
              {{ preset.label }}
            </button>
          }
        </div>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Color mode
          <select class="theme-select" [value]="theme.settings().mode"
            (change)="theme.patch({ mode: $any($event.target).value })">
            @for (value of modes; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Palette
          <select class="theme-select" [value]="theme.settings().palette"
            (change)="theme.patch({ palette: $any($event.target).value })">
            @for (value of palettes; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Interface font
          <select class="theme-select" [value]="theme.settings().uiFont"
            (change)="theme.patch({ uiFont: $any($event.target).value })">
            @for (value of uiFonts; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Note font
          <select class="theme-select" [value]="theme.settings().editorFont"
            (change)="theme.patch({ editorFont: $any($event.target).value })">
            @for (value of editorFonts; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Density
          <select class="theme-select" [value]="theme.settings().density"
            (change)="theme.patch({ density: $any($event.target).value })">
            @for (value of densities; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Corners
          <select class="theme-select" [value]="theme.settings().radius"
            (change)="theme.patch({ radius: $any($event.target).value })">
            @for (value of radii; track value) { <option [value]="value">{{ value }}</option> }
          </select>
        </label>

        <button hlmBtn size="sm" variant="ghost" (click)="theme.reset()">Reset appearance</button>
      </div>
    </details>
  `,
})
export class ThemeSettingsComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly modes = THEME_MODES;
  protected readonly palettes = THEME_PALETTES;
  protected readonly uiFonts = UI_FONTS;
  protected readonly editorFonts = EDITOR_FONTS;
  protected readonly densities = DENSITIES;
  protected readonly radii = RADII;

  protected readonly presets: ReadonlyArray<{ id: ThemePresetId; label: string }> = [
    { id: 'standard', label: 'Standard' },
    { id: 'focus', label: 'Focus' },
    { id: 'reading', label: 'Reading' },
    { id: 'night', label: 'Night' },
    { id: 'creative', label: 'Creative' },
  ];
}
```

Add the reusable control style to `foundations.css`:

```css
@layer components {
  .theme-select {
    @apply h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground;
    @apply focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50;
  }
}
```

Place `<app-theme-settings />` in a fixed footer area of `WorkspaceSidebarComponent`, not inside its scrolling Workspace list. Restructure the sidebar root as `flex h-full min-h-0 flex-col`; give the list `min-h-0 flex-1 overflow-y-auto`, then render settings below it.

On small screens, put the same component in a Spartan drawer or settings dialog. Maintain one component and one ThemeService; do not duplicate the form logic.

Checkpoint:

- every control has a visible label;
- keyboard-only users can open, change, and reset settings;
- settings persist after reload;
- presets update every field;
- UI font and editor font change independently.

---

## 12. Phase 5 — rebuild the Tiptap integration correctly

### 12.1 Understand the current stack

The project currently uses:

- Tiptap 3.30 packages;
- `tiptap-markdown` 0.9, a community extension with a compatible Tiptap 3 peer range;
- Markdown strings as the backend storage format.

Keep that combination during the UI refactor. Do not simultaneously migrate to Tiptap's newer official Markdown package. A storage-format migration is a separate change requiring round-trip tests for existing notes.

### 12.2 Why `prose` is not enough

Tiptap is headless and creates `.ProseMirror` DOM at runtime. The project uses `prose prose-sm`, but `@tailwindcss/typography` is not installed. Therefore, define editor content styles explicitly in the global `editor.css` file. Global CSS is intentional: Angular's emulated component styles do not automatically scope to DOM created internally by ProseMirror.

### 12.3 `src/styles/editor.css`

```css
@layer components {
  .note-editor {
    @apply flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card;
  }

  .note-editor__toolbar {
    @apply sticky top-0 z-10 flex shrink-0 flex-wrap items-center gap-1 border-b border-border;
    @apply bg-card/95 p-2 backdrop-blur supports-[backdrop-filter]:bg-card/80;
  }

  .note-editor__scroll {
    @apply min-h-0 flex-1 overflow-y-auto overscroll-contain;
    scrollbar-gutter: stable;
  }

  .note-editor .tiptap {
    min-height: 100%;
    max-width: var(--editor-measure);
    margin-inline: auto;
    padding: clamp(1rem, 2.5vw, 2rem);
    color: var(--foreground);
    font-family: var(--font-editor);
    font-size: var(--editor-font-size);
    line-height: var(--editor-line-height);
    caret-color: var(--primary);
    outline: none;
  }

  .note-editor .tiptap > * + * { margin-top: 0.8em; }
  .note-editor .tiptap p { margin-block: 0.65em; }

  .note-editor .tiptap h1,
  .note-editor .tiptap h2,
  .note-editor .tiptap h3 {
    color: var(--foreground);
    font-family: var(--font-sans);
    font-weight: 700;
    line-height: 1.2;
    text-wrap: balance;
  }

  .note-editor .tiptap h1 { margin-top: 1.5em; font-size: 2rem; }
  .note-editor .tiptap h2 { margin-top: 1.35em; font-size: 1.5rem; }
  .note-editor .tiptap h3 { margin-top: 1.2em; font-size: 1.25rem; }

  .note-editor .tiptap ul { list-style: disc; padding-left: 1.5rem; }
  .note-editor .tiptap ol { list-style: decimal; padding-left: 1.5rem; }
  .note-editor .tiptap li + li { margin-top: 0.25rem; }

  .note-editor .tiptap blockquote {
    border-left: 0.25rem solid var(--primary);
    background: var(--muted);
    color: var(--muted-foreground);
    margin-inline: 0;
    padding: 0.75rem 1rem;
    border-radius: 0 var(--radius) var(--radius) 0;
  }

  .note-editor .tiptap code {
    border-radius: 0.35rem;
    background: var(--muted);
    padding: 0.15em 0.35em;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.9em;
  }

  .note-editor .tiptap pre {
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: color-mix(in oklch, var(--foreground) 8%, var(--background));
    padding: 1rem;
  }

  .note-editor .tiptap pre code { background: transparent; padding: 0; }

  .note-editor .tiptap a {
    color: var(--primary);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .note-editor .tiptap img {
    max-width: 100%;
    height: auto;
    border-radius: var(--radius);
  }

  .note-editor .tiptap table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    overflow: hidden;
  }

  .note-editor .tiptap th,
  .note-editor .tiptap td {
    position: relative;
    min-width: 5rem;
    border: 1px solid var(--border);
    padding: 0.5rem 0.625rem;
    vertical-align: top;
  }

  .note-editor .tiptap th {
    background: var(--muted);
    font-family: var(--font-sans);
    font-weight: 600;
  }

  .note-editor .tiptap .selectedCell::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    background: color-mix(in oklch, var(--primary) 18%, transparent);
  }

  .note-editor .tiptap p.is-editor-empty:first-child::before {
    float: left;
    height: 0;
    pointer-events: none;
    color: var(--muted-foreground);
    content: attr(data-placeholder);
  }

  .note-editor .tiptap:focus-visible {
    box-shadow: inset 0 0 0 2px color-mix(in oklch, var(--ring) 45%, transparent);
  }
}
```

Install Tiptap's Placeholder extension only if you want the placeholder rule:

```powershell
npm.cmd install @tiptap/extension-placeholder
```

Otherwise remove the `.is-editor-empty` rule.

### 12.4 Correct the editor's lifecycle and external synchronization

The editor should receive a document identity as well as content:

```ts
readonly documentId = input.required<string>();
readonly content = input<string>('');
readonly contentChange = output<string>();
```

In the parent:

```html
<app-note-editor
  class="min-h-0 flex-1"
  [documentId]="note.id"
  [content]="note.content"
  (contentChange)="onContentChange($event, note)"
/>
```

Use `AfterViewInit`, an editor-ready signal, and an effect for external changes:

```ts
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Editor } from '@tiptap/core';

export class NoteEditorComponent implements AfterViewInit, OnDestroy {
  readonly documentId = input.required<string>();
  readonly content = input<string>('');
  readonly contentChange = output<string>();

  private readonly hostRef = viewChild.required<ElementRef<HTMLDivElement>>('editorHost');
  private readonly editorReady = signal(false);
  private readonly editorRevision = signal(0);
  private lastDocumentId: string | null = null;

  protected editor?: Editor;

  private readonly synchronizeExternalContent = effect(() => {
    const ready = this.editorReady();
    const documentId = this.documentId();
    const content = this.content();

    if (!ready || !this.editor) return;

    const documentChanged = documentId !== this.lastDocumentId;
    const contentChanged = this.getMarkdown() !== content;

    if (documentChanged || contentChanged) {
      this.editor.commands.setContent(content, { emitUpdate: false });
      this.lastDocumentId = documentId;
      this.editorRevision.update((value) => value + 1);
    }
  });

  ngAfterViewInit(): void {
    this.editor = new Editor({
      element: this.hostRef().nativeElement,
      extensions: [
        StarterKit,
        Table.configure({ resizable: true }),
        TableRow,
        TableHeader,
        TableCell,
        Image.configure({ allowBase64: false }),
        Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
        Markdown.configure({ html: false }),
      ],
      content: this.content(),
      editorProps: {
        attributes: {
          class: 'tiptap',
          role: 'textbox',
          'aria-label': 'Note content',
          'aria-multiline': 'true',
          spellcheck: 'true',
        },
      },
      onUpdate: ({ editor }) => {
        this.editorRevision.update((value) => value + 1);
        this.contentChange.emit(this.readMarkdown(editor));
      },
      onTransaction: () => this.editorRevision.update((value) => value + 1),
    });

    this.lastDocumentId = this.documentId();
    this.editorReady.set(true);
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  protected isActive(name: string, attributes?: Record<string, unknown>): boolean {
    this.editorRevision();
    return this.editor?.isActive(name, attributes) ?? false;
  }

  protected canRun(command: 'undo' | 'redo'): boolean {
    this.editorRevision();
    if (!this.editor) return false;
    return command === 'undo' ? this.editor.can().undo() : this.editor.can().redo();
  }

  private getMarkdown(): string {
    return this.editor ? this.readMarkdown(this.editor) : '';
  }

  private readMarkdown(editor: Editor): string {
    return (editor.storage as {
      markdown: { getMarkdown(): string };
    }).markdown.getMarkdown();
  }
}
```

Keep the actual extension imports from the current component. The snippet focuses on lifecycle and state synchronization.

### 12.5 Fix the height chain

Every flex child that should shrink and scroll needs `min-h-0`.

The Note panel structure should resemble:

```html
<div class="grid h-full min-h-0 grid-cols-1 md:grid-cols-[var(--feature-sidebar-width)_minmax(0,1fr)]">
  <aside class="min-h-0 overflow-y-auto border-r border-border bg-sidebar p-3">
    <!-- searchable note list -->
  </aside>

  <section class="flex min-h-0 min-w-0 flex-col bg-background">
    @if (selected(); as note) {
      <header class="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
        <!-- title, save state, actions -->
      </header>

      <app-note-editor
        class="min-h-0 flex-1 p-3 md:p-4"
        [documentId]="note.id"
        [content]="note.content"
        (contentChange)="onContentChange($event, note)"
      />
    } @else {
      <app-empty-state class="m-auto" />
    }
  </section>
</div>
```

Inside `NoteEditorComponent`:

```html
<div class="note-editor">
  <div class="note-editor__toolbar" role="toolbar" aria-label="Note formatting">
    <!-- toolbar controls -->
  </div>
  <div class="note-editor__scroll">
    <div #editorHost></div>
  </div>
</div>
```

### 12.6 Accessible toolbar pattern

Every icon-only control needs an accessible name. Toggle controls also need state.

```html
<button
  hlmBtn
  type="button"
  size="icon-sm"
  [variant]="isActive('bold') ? 'secondary' : 'ghost'"
  [attr.aria-pressed]="isActive('bold')"
  aria-label="Bold"
  title="Bold (Ctrl+B)"
  (click)="editor?.chain().focus().toggleBold().run()"
>
  <lucide-icon [img]="Bold" aria-hidden="true" />
</button>
```

Apply this to bold, italic, lists, headings, blockquote, code, and other toggle commands. For undo/redo:

```html
<button hlmBtn type="button" size="icon-sm" variant="ghost"
  aria-label="Undo" title="Undo (Ctrl+Z)"
  [disabled]="!canRun('undo')"
  (click)="editor?.chain().focus().undo().run()">
  <lucide-icon [img]="Undo2" aria-hidden="true" />
</button>
```

Use separators between groups: history, text style, blocks, insert, export. On narrow screens, allow wrapping or move low-frequency insert actions into a menu.

### 12.7 Link and image interaction

Replace `prompt()` with the existing `DialogHelperService`:

```ts
private readonly dialogs = inject(DialogHelperService);

protected async editLink(): Promise<void> {
  const current = this.editor?.getAttributes('link')['href'] as string | undefined;
  const url = await this.dialogs.promptText({
    title: current ? 'Edit link' : 'Add link',
    label: 'URL',
    initialValue: current ?? 'https://',
    confirmLabel: current ? 'Update' : 'Add',
  });

  if (url === null || !this.editor) return;
  if (!url.trim()) {
    this.editor.chain().focus().extendMarkRange('link').unsetLink().run();
    return;
  }

  this.editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
}
```

For image URLs, validate `http:`/`https:` and give the image an alt-text field. A better later version uploads files to the backend instead of hotlinking arbitrary URLs.

### 12.8 Export without leaking object URLs

```ts
protected exportMarkdown(): void {
  const blob = new Blob([this.getMarkdown()], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'note.md';
  link.click();
  URL.revokeObjectURL(url);
}
```

Checkpoint:

- editor appears at full available height;
- switching Note A → Note B always shows B's content;
- toolbar active states follow selection;
- toolbar is usable with keyboard only;
- buttons have accessible names;
- headings, lists, code, links, images, quotes, and tables work in light/dark modes;
- existing Markdown notes round-trip without data loss;
- export works repeatedly without retaining object URLs.

---

## 13. Phase 6 — make Note selection and autosave correct

### 13.1 Select by ID, derive the entity

Replace:

```ts
protected readonly selected = signal<Note | null>(null);
```

with:

```ts
protected readonly selectedId = signal<string | null>(null);

protected readonly selected = computed(() => {
  const id = this.selectedId();
  if (!id) return null;
  return this.noteStore.notes().find((note) => note.id === id) ?? null;
});

select(note: Note): void {
  this.selectedId.set(note.id);
}
```

Now store updates flow into the open Note automatically. On scope change, set `selectedId` to `null`.

Use `linkedSignal` if you later want “keep the selected Note if it still exists, otherwise select the first Note.” That is writable state dependent on the Note list, which is exactly the problem `linkedSignal` solves.

### 13.2 Avoid cancelling saves for other notes

The current `NoteStore.update` uses `switchMap` for every update request. A new request for Note B can cancel an in-flight save for Note A.

For this small project, change the update method's flattening operator to `concatMap`:

```ts
update: rxMethod<{ id: string; request: UpdateNoteRequest }>(
  pipe(
    concatMap(({ id, request }) =>
      service.update(id, request).pipe(
        tapResponse({
          next: () => patchState(store, {
            notes: store.notes().map((note) =>
              note.id === id
                ? { ...note, ...request, updatedAt: new Date().toISOString() }
                : note,
            ),
          }),
          error: (error: Error) => patchState(store, { error: error.message }),
        }),
      ),
    ),
  ),
),
```

Because input is already debounced, the queue should stay small. If traffic grows, group updates by Note ID and use `switchMap` inside each group so only older saves for the same note are cancelled.

### 13.3 Show an honest save state

Use a state machine, not only a spinner:

```ts
type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
```

Desired transitions:

```text
editor update -> dirty
debounce fires -> saving
API succeeds -> saved -> idle after a short delay
API fails -> error (do not pretend it saved)
```

Display this beside the Note title in an `aria-live="polite"` region:

```html
<span class="text-xs text-muted-foreground" aria-live="polite">
  @switch (saveState()) {
    @case ('dirty') { Unsaved changes }
    @case ('saving') { Saving… }
    @case ('saved') { Saved }
    @case ('error') { Save failed — retry }
  }
</span>
```

Do not show “Saved” immediately when the debounce fires. Show it only after API success.

### 13.4 Title editing

The current title input removes the visible focus outline. Replace `outline-none` with a deliberate focus style:

```html
<input
  aria-label="Note title"
  [value]="note.title"
  (blur)="saveTitle($event, note)"
  class="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-lg font-semibold
         text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
/>
```

Checkpoint:

- selected Note always reflects its current store object;
- editing two notes quickly does not lose the first save;
- save status matches actual requests;
- failed save remains visible and retryable;
- title field has a visible keyboard focus indicator.

---

## 14. Phase 7 — coherent shell and responsive layout

### 14.1 Use one layout vocabulary

Adopt consistent component roles:

- **App sidebar:** Workspaces, Folder tree, appearance/settings.
- **Scope header:** active location, breadcrumb/context, global actions.
- **Module tabs:** Notes, Documents, Scribbles, Chat.
- **Feature sidebar:** collection/search/filter for the active module.
- **Feature canvas:** editor, viewer, canvas, or conversation.

Use the same dimensions and surface hierarchy across modules.

### 14.2 Desktop shell

```html
<div class="grid h-dvh min-h-0 bg-background md:grid-cols-[var(--app-sidebar-width)_minmax(0,1fr)]">
  <aside class="hidden min-h-0 border-r border-sidebar-border bg-sidebar md:block">
    <app-workspace-sidebar />
  </aside>

  <main class="flex min-h-0 min-w-0 flex-col">
    <header class="flex h-14 shrink-0 items-center gap-3 border-b border-border px-3 md:px-4">
      <!-- mobile menu, scope label, actions -->
    </header>

    <div class="min-h-0 flex-1 overflow-hidden">
      <app-submodule-tabs />
    </div>
  </main>
</div>
```

Prefer `h-dvh` to `h-screen` for modern mobile browser chrome behavior.

### 14.3 Mobile behavior

At widths below `md`:

- hide the persistent app sidebar;
- show a menu button in the header;
- open the Workspace/Folder tree in the existing Spartan drawer;
- show the feature list as a separate list screen or drawer instead of squeezing two sidebars onto 390px;
- keep the editor toolbar horizontally scrollable or grouped into a compact menu;
- ensure minimum touch targets are about 40–44px even in compact mode.

Do not merely change `w-72` to `w-full`. Define the interaction model for navigation and detail views.

### 14.4 Tabs

Tabs should communicate structure and current state. Prefer the Spartan Tabs component if generated. If keeping buttons temporarily:

- wrap them in `role="tablist"`;
- each button needs `role="tab"`, `aria-selected`, and a related panel ID;
- arrow-key navigation is expected for a true tab widget;
- otherwise call the UI a navigation bar, not tabs.

On small screens, use icons plus short labels and horizontal scrolling. Preserve a visible current indicator beyond color alone, such as a bottom border.

### 14.5 Selection rows

Every Workspace, Folder, Note, or Scribble row should share these states:

```text
default       text-muted-foreground
hover         bg-accent/60 text-accent-foreground
selected      bg-accent text-accent-foreground font-medium
focus-visible ring-2 ring-ring/50
disabled      opacity-50 pointer-events-none
```

Use `aria-current="page"` or `aria-selected="true"` on the active row as appropriate. Do not reveal essential actions only on hover; keyboard focus and touch devices must also expose them. Use `group-focus-within:opacity-100` alongside `group-hover:opacity-100`.

Checkpoint:

- 1440px layout has stable sidebar/editor proportions;
- 768px and 390px layouts do not create horizontal page scrolling;
- navigation remains usable with keyboard and touch;
- the active scope, tab, and item are visually distinct;
- no content area depends on a magic `calc(100vh - ...)` value.

---

## 15. Phase 8 — systemic UX polish

### 15.1 Finish the dialog migration

Replace every remaining native `prompt()`/`confirm()` in:

- Workspace sidebar;
- Folder tree and nodes;
- Note panel;
- Scribble panel;
- Tiptap link and image actions.

Use `DialogHelperService`. Expand `TextInputDialogContext` with optional input type, placeholder, validation message, and helper text rather than creating one-off browser prompts.

For destructive actions, state the object and consequence:

```text
Title: Delete “Biology Notes”?
Message: This note will be permanently deleted. This action cannot be undone.
Buttons: Cancel / Delete note
```

Focus should return to the invoking control when the dialog closes; Spartan/CDK should handle this if used normally.

### 15.2 Shared empty, loading, and error states

Create small shared components or consistent templates for:

- loading skeleton;
- empty collection with primary action;
- empty selection;
- inline API error with retry;
- destructive confirmation;
- save state.

An empty Note panel should explain both the state and next action:

```text
No notes in this folder
Create a note to start collecting ideas here.
[New note]
```

Avoid only saying “Select or create a note.” when you can offer the action directly.

### 15.3 Error colors

Replace hardcoded `text-red-600` with semantic styling:

```html
<div role="alert" class="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
  {{ store.error() }}
</div>
```

Error messages must say what failed and what the user can do. Log technical detail separately.

### 15.4 Toast ownership

Stores currently emit some toasts while some components emit duplicate success toasts. Choose one owner. Recommended rule:

- stores own API result state;
- feature orchestration methods trigger one user-facing toast after success;
- never toast and show the same success twice;
- persistent errors stay inline even if a toast is also used.

Ensure the root toaster receives the current light/dark mode if the Sonner wrapper requires an explicit theme input.

### 15.5 Search and information scent

Add search fields when a collection can grow beyond roughly 10–15 items:

- Notes: title search and last-updated sort;
- Workspaces/Folders: filter tree without destroying expansion state;
- Documents: filename/type search;
- Chat: session selector later.

Show secondary metadata where useful: updated time, document type/size, message source count. Keep it visually quiet with `text-muted-foreground`.

### 15.6 Naming and code consistency

Clean up these current inconsistencies:

- remove unused imports from `App`;
- remove obsolete commented `<textarea>` markup;
- remove “Adjust path if copied” and similar scaffold comments;
- remove `console.log` calls from production flows;
- correct `api-responce.models.ts` to `api-response.model.ts` in a dedicated refactor;
- standardize `imports: [HlmButtonImports]` versus spread syntax based on the actual exported type;
- use one active app shell;
- replace `//view document` in the template with a real HTML comment or nothing.

### 15.7 Document viewer follow-up

Although not the main goal, the viewer needs polish:

- cancel/ignore stale requests when the selected document changes;
- show loading and parse errors;
- reset old HTML/text before loading a new file;
- constrain viewer height with `min-h-0`;
- treat uploaded documents as potentially untrusted and keep Angular sanitization in the path;
- add `rel="noopener noreferrer"` to links opened with `target="_blank"`.

Checkpoint:

- no native prompt/confirm remains;
- every destructive action is confirmed consistently;
- loading, empty, error, and success states are intentional;
- no duplicate success toast occurs;
- icon buttons have accessible names;
- hover-only actions are also available on focus and touch.

---

## 16. Signals: a practical guide for this codebase

### Use `signal` for writable local state

Good:

```ts
readonly selectedId = signal<string | null>(null);
readonly draft = signal('');
readonly sidebarOpen = signal(false);
```

### Use `computed` for read-only derived state

Good:

```ts
readonly selectedNote = computed(() =>
  this.noteStore.notes().find((note) => note.id === this.selectedId()) ?? null,
);

readonly filteredNotes = computed(() => {
  const query = this.query().trim().toLowerCase();
  return this.noteStore.notes().filter((note) => note.title.toLowerCase().includes(query));
});
```

Do not recalculate and assign these values in an effect.

### Use `linkedSignal` for writable state that depends on other state

Use it when the Note list changes and selection should remain valid while still being user-changeable.

Conceptually:

```ts
readonly selectedId = linkedSignal({
  source: this.noteStore.notes,
  computation: (notes, previous) => {
    const previousId = previous?.value;
    return notes.some((note) => note.id === previousId)
      ? previousId
      : notes[0]?.id ?? null;
  },
});
```

### Use `effect` only for imperative side effects

Good uses in this app:

- apply theme attributes to `<html>`;
- persist theme state to local storage;
- synchronize an Angular input into Tiptap;
- reload a store when `ActiveScopeStore.scope()` changes;
- render into Excalidraw/canvas;
- interact with browser APIs.

Avoid:

- copying one signal into another;
- deriving filtered lists;
- using effects as event handlers;
- starting unmanaged subscriptions each time an effect reruns.

### Signal Store versus service signal

Use NgRx Signal Store when state has API workflows, entity collections, loading/error state, or multiple feature consumers. Use a simple signal service for small app-wide presentation preferences such as theme settings.

---

## 17. Testing strategy

### 17.1 ThemeService unit tests

Test at least:

1. default settings when storage is empty;
2. valid stored settings are restored;
3. invalid JSON falls back safely;
4. `dark` class is added/removed;
5. data attributes are applied;
6. `system` follows `matchMedia`;
7. settings persist after change;
8. preset and reset work.

### 17.2 Note editor tests

Test at least:

1. editor creates after the host view exists;
2. editor destroys with the component;
3. selecting another `documentId` calls `setContent` without emitting a user update;
4. user edits emit Markdown;
5. active toolbar state updates after a transaction;
6. export produces Markdown and revokes its URL;
7. invalid/empty link input is handled;
8. existing Markdown fixtures round-trip.

Create fixtures containing:

- headings;
- bold and italic;
- nested lists;
- links;
- code blocks;
- tables;
- image syntax;
- empty document;
- Unicode and emoji.

### 17.3 Store tests

Test that:

- scope change resets selected ID;
- update success patches the matching Note only;
- two note saves are not cancelled across different IDs;
- failure exposes an error and does not show “Saved.”

### 17.4 Manual accessibility checklist

Use only the keyboard:

1. navigate Workspaces and Folders;
2. open Notes;
3. choose a Note;
4. edit title and content;
5. use every toolbar control;
6. open and close dialogs;
7. change theme settings;
8. return focus to the expected place.

Also verify:

- focus is always visible;
- no keyboard trap exists outside intentional modal focus traps;
- screen-reader names make sense for icon buttons;
- active states are exposed with ARIA, not only color;
- status text uses `aria-live` appropriately;
- zoom at 200% still works;
- `prefers-reduced-motion` removes unnecessary motion;
- light/dark and each palette maintain readable contrast.

### 17.5 Responsive matrix

For each width, test all four modules and both themes:

| Width | Expected behavior |
|---|---|
| 1440 | full app sidebar + feature sidebar + canvas |
| 1024 | same structure, slightly narrower content |
| 768 | app sidebar becomes drawer; feature list remains usable |
| 390 | one primary pane at a time; no horizontal page scroll |

---

## 18. Recommended commit sequence

```text
chore(ui): record baseline and remove dead template comments
refactor(theme): split global tokens and foundation styles
feat(theme): add signal theme service and persistence
feat(theme): add appearance settings and experience presets
fix(notes): correct tiptap lifecycle and external content sync
style(notes): add theme-aware editor typography and tables
fix(notes): derive selection from store and serialize autosaves
refactor(ui): standardize dialogs empty states and errors
feat(layout): add responsive sidebar and feature navigation
test(ui): cover theme service note editor and save behavior
```

Each commit should build before moving on. Avoid one large “UI polish” commit; it will be difficult to review or bisect.

---

## 19. Definition of done

The refinement is complete when all of these are true.

### Theme

- [ ] light, dark, and system mode work;
- [ ] mode reacts to OS changes in system mode;
- [ ] preferences persist without a flash on reload;
- [ ] palette, UI font, editor font, density, and radius can be changed;
- [ ] experience presets work;
- [ ] Spartan components and Tiptap use the same semantic system;
- [ ] no feature component mutates `<html>` directly.

### Notes/Tiptap

- [ ] editor mounts and destroys safely;
- [ ] switching notes never shows stale content;
- [ ] Markdown round-trips for existing notes;
- [ ] editor fills the panel and scrolls internally;
- [ ] toolbar shows active and disabled states;
- [ ] every icon button has an accessible name;
- [ ] link/image dialogs are themed;
- [ ] tables, code, quotes, links, images, lists, and headings are styled in both modes;
- [ ] autosave cannot cancel another note's save;
- [ ] save status is honest and failures are recoverable.

### Whole application

- [ ] one active shell architecture remains;
- [ ] visual hierarchy is consistent across modules;
- [ ] mobile navigation has an intentional drawer/single-pane behavior;
- [ ] all empty/loading/error states are usable;
- [ ] no native prompts/confirms remain;
- [ ] no essential control appears only on hover;
- [ ] keyboard navigation and focus visibility work;
- [ ] no horizontal page scroll at 390px;
- [ ] build and tests pass.

---

## 20. What not to do

- Do not upgrade Angular, SpartanNG, Tailwind, and Tiptap during the same refactor.
- Do not replace semantic utilities with fixed palette utilities.
- Do not use Caveat as the default interface font.
- Do not place theme settings in a feature store.
- Do not expose arbitrary CSS strings from local storage and assign them to `style`; persist validated enum values.
- Do not use `effect` for every derived value.
- Do not recreate the editor on every keystroke.
- Do not call `setContent` without `{ emitUpdate: false }` for external synchronization.
- Do not rely on `prose` unless the typography plugin is actually installed and configured.
- Do not hide focus outlines without an equally visible replacement.
- Do not mark the polish complete while mobile, loading, empty, error, and keyboard states are untested.

---

## 21. Official references

- Angular Signals overview: <https://angular.dev/guide/signals>
- Angular `linkedSignal`: <https://angular.dev/guide/signals/linked-signal>
- Tailwind theme variables: <https://tailwindcss.com/docs/theme>
- Tailwind dark mode: <https://tailwindcss.com/docs/dark-mode>
- SpartanNG theming: <https://spartan.ng/documentation/theming>
- SpartanNG dark mode: <https://spartan.ng/documentation/dark-mode>
- SpartanNG styles: <https://spartan.ng/documentation/styles>
- Tiptap Editor API: <https://tiptap.dev/docs/editor/api/editor>
- Tiptap commands: <https://tiptap.dev/docs/editor/api/commands>
- Tiptap `setContent`: <https://tiptap.dev/docs/editor/api/commands/content/set-content>

Use the installed package versions as the source of truth when an online example targets a different major version.

---

## 22. Suggested first working session

If you only have one focused session, do this subset:

1. Run and record the baseline.
2. Fix the Note panel `min-h-0`/flex height chain.
3. Move Tiptap initialization to `ngAfterViewInit`.
4. Pass `documentId` and synchronize external content with `emitUpdate: false`.
5. Replace `prose` with the global `editor.css` styles.
6. Change Note selection from object to ID + `computed`.
7. Change Note updates from global `switchMap` to `concatMap`.
8. Add toolbar labels, active states, and disabled states.
9. Build and manually test switching rapidly between two Notes.

That session fixes the highest-risk usability and data-correctness problems. Add the full ThemeService immediately after that foundation is stable.

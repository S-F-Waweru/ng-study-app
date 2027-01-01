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

const STORAGE_KEY = 'ng-study-app.theme.v3';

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

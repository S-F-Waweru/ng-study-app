export const THEME_MODES = ['light', 'dark', 'system'] as const;
export const THEME_PALETTES = ['ink', 'indigo', 'forest', 'amber', 'berry', 'parchment'] as const;
export const UI_FONTS = ['modern', 'system'] as const;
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
  palette: 'ink',
  uiFont: 'modern',
  editorFont: 'sans',
  density: 'comfortable',
  radius: 'round',
};

export type ThemePresetId = 'standard' | 'book' | 'focus' | 'reading' | 'night' | 'creative';

export const THEME_PRESETS: Readonly<Record<ThemePresetId, ThemeSettings>> = {
  standard: { ...DEFAULT_THEME },
  /** A bound book: parchment palette and serif pages. */
  book: {
    mode: 'light', palette: 'parchment', uiFont: 'modern', editorFont: 'serif',
    density: 'comfortable', radius: 'round',
  },
  focus: {
    mode: 'system', palette: 'forest', uiFont: 'modern', editorFont: 'sans',
    density: 'compact', radius: 'round',
  },
  reading: {
    mode: 'light', palette: 'amber', uiFont: 'modern', editorFont: 'serif',
    density: 'comfortable', radius: 'round',
  },
  night: {
    mode: 'dark', palette: 'ink', uiFont: 'modern', editorFont: 'sans',
    density: 'comfortable', radius: 'round',
  },
  creative: {
    mode: 'system', palette: 'berry', uiFont: 'modern', editorFont: 'handwritten',
    density: 'comfortable', radius: 'round',
  },
};

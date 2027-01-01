export const THEME_MODES = ['light', 'dark', 'system'] as const;
export const THEME_PALETTES = ['indigo', 'forest', 'amber', 'berry', 'parchment'] as const;
export const UI_FONTS = ['handwritten', 'inter', 'system'] as const;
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
  uiFont: 'handwritten',
  editorFont: 'sans',
  density: 'comfortable',
  radius: 'soft',
};

export type ThemePresetId = 'standard' | 'book' | 'focus' | 'reading' | 'night' | 'creative';

export const THEME_PRESETS: Readonly<Record<ThemePresetId, ThemeSettings>> = {
  standard: { ...DEFAULT_THEME },
  /** A bound book: parchment palette, serif pages, squared corners. */
  book: {
    mode: 'light', palette: 'parchment', uiFont: 'handwritten', editorFont: 'serif',
    density: 'comfortable', radius: 'square',
  },
  focus: {
    mode: 'system', palette: 'forest', uiFont: 'handwritten', editorFont: 'sans',
    density: 'compact', radius: 'soft',
  },
  reading: {
    mode: 'light', palette: 'amber', uiFont: 'handwritten', editorFont: 'serif',
    density: 'comfortable', radius: 'soft',
  },
  night: {
    mode: 'dark', palette: 'indigo', uiFont: 'handwritten', editorFont: 'sans',
    density: 'comfortable', radius: 'soft',
  },
  creative: {
    mode: 'system', palette: 'berry', uiFont: 'handwritten', editorFont: 'handwritten',
    density: 'comfortable', radius: 'round',
  },
};

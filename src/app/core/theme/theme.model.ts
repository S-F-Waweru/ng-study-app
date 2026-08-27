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

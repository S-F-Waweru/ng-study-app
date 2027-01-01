import { Component, inject } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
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
  imports: [HlmButtonImports, SketchBorderDirective],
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
          <select class="theme-select" appSketchBorder [value]="theme.settings().mode"
            (change)="theme.patch({ mode: $any($event.target).value })">
            @for (value of modes; track value) { <option [value]="value">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Palette
          <select class="theme-select" appSketchBorder [value]="theme.settings().palette"
            (change)="theme.patch({ palette: $any($event.target).value })">
            @for (value of palettes; track value) { <option [value]="value">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Interface font
          <select class="theme-select" appSketchBorder [value]="theme.settings().uiFont"
            (change)="theme.patch({ uiFont: $any($event.target).value })">
            @for (value of uiFonts; track value) { <option [value]="value">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Note font
          <select class="theme-select" appSketchBorder [value]="theme.settings().editorFont"
            (change)="theme.patch({ editorFont: $any($event.target).value })">
            @for (value of editorFonts; track value) { <option [value]="value">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Density
          <select class="theme-select" appSketchBorder [value]="theme.settings().density"
            (change)="theme.patch({ density: $any($event.target).value })">
            @for (value of densities; track value) { <option [value]="value">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1 text-xs text-muted-foreground">
          Corners
          <select class="theme-select" appSketchBorder [value]="theme.settings().radius"
            (change)="theme.patch({ radius: $any($event.target).value })">
            @for (value of radii; track value) { <option [value]="value">{{ label(value) }}</option> }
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
    { id: 'standard', label: 'Notebook' },
    { id: 'book', label: 'Book' },
    { id: 'focus', label: 'Focus' },
    { id: 'reading', label: 'Reading' },
    { id: 'night', label: 'Night' },
    { id: 'creative', label: 'Creative' },
  ];

  /** "handwritten" reads better than the raw token in the pickers. */
  protected label(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}

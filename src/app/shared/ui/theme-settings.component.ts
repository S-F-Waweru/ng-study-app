import { Component, inject } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { SettingsPageComponent } from './settings-page.component';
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
  imports: [HlmButtonImports, SettingsPageComponent],
  template: `
    <app-settings-page heading="Appearance">
      <section class="paper-card">
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Experience presets">
          @for (preset of presets; track preset.id) {
            <button hlmBtn variant="outline" (click)="theme.applyPreset(preset.id)">
              {{ preset.label }}
            </button>
          }
        </div>

        <label class="grid gap-1.5 text-sm font-medium">
          Color mode
          <select class="theme-select"
            (change)="theme.patch({ mode: $any($event.target).value })">
            @for (value of modes; track value) { <option [value]="value" [selected]="value === theme.settings().mode">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1.5 text-sm font-medium">
          Palette
          <select class="theme-select"
            (change)="theme.patch({ palette: $any($event.target).value })">
            @for (value of palettes; track value) { <option [value]="value" [selected]="value === theme.settings().palette">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1.5 text-sm font-medium">
          Interface font
          <select class="theme-select"
            (change)="theme.patch({ uiFont: $any($event.target).value })">
            @for (value of uiFonts; track value) { <option [value]="value" [selected]="value === theme.settings().uiFont">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1.5 text-sm font-medium">
          Note font
          <select class="theme-select"
            (change)="theme.patch({ editorFont: $any($event.target).value })">
            @for (value of editorFonts; track value) { <option [value]="value" [selected]="value === theme.settings().editorFont">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1.5 text-sm font-medium">
          Density
          <select class="theme-select"
            (change)="theme.patch({ density: $any($event.target).value })">
            @for (value of densities; track value) { <option [value]="value" [selected]="value === theme.settings().density">{{ label(value) }}</option> }
          </select>
        </label>

        <label class="grid gap-1.5 text-sm font-medium">
          Corners
          <select class="theme-select"
            (change)="theme.patch({ radius: $any($event.target).value })">
            @for (value of radii; track value) { <option [value]="value" [selected]="value === theme.settings().radius">{{ label(value) }}</option> }
          </select>
        </label>

        <button hlmBtn variant="ghost" (click)="theme.reset()">Reset appearance</button>
      </section>
    </app-settings-page>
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
    { id: 'standard', label: 'Default' },
    { id: 'book', label: 'Book' },
    { id: 'focus', label: 'Focus' },
    { id: 'reading', label: 'Reading' },
    { id: 'night', label: 'Night' },
    { id: 'creative', label: 'Creative' },
  ];

  /** Capitalised for the pickers. */
  protected label(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}

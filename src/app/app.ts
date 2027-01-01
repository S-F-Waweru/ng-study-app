import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BrnSonnerToaster } from '@spartan-ng/brain/sonner';
import { ThemeService } from './core/theme/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BrnSonnerToaster],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('ng-study-app');
  // instantiated so the theme is applied to <html> on boot
  private readonly theme = inject(ThemeService);
}

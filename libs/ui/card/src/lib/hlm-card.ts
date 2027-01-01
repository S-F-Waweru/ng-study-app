import { Directive, input } from '@angular/core';
import { classes, SketchBorderDirective } from '@spartan-ng/helm/utils';
import { HlmCardConfig, injectHlmCardConfig } from './hlm-card.token';

@Directive({
  selector: '[hlmCard],hlm-card',
  hostDirectives: [SketchBorderDirective],
  host: {
    'data-slot': 'card',
    '[attr.data-size]': 'size()',
  },
})
export class HlmCard {
  private readonly _defaultConfig = injectHlmCardConfig();
  public readonly size = input<HlmCardConfig['size']>(this._defaultConfig.size);

  constructor() {
    classes(
      () =>
        'bg-card text-card-foreground gap-(--card-spacing) overflow-hidden rounded-[4px] py-(--card-spacing) text-sm [--card-spacing:--spacing(6)] has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(4)] *:[img:first-child]:rounded-t-[4px] *:[img:last-child]:rounded-b-[4px] group/card flex flex-col',
    );
  }
}
